
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import {
  SUPABASE_URL,
  SUPABASE_KEY,
  COURSES,
  TIMETABLE,
  PERIODS
} from "./config.js";

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

// Allow ai-study.js to use the existing Supabase session.
window.classHubSupabase = sb;

const $ = s => document.querySelector(s);

const esc = s =>
  String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

const safeUrl = u => /^https?:\/\//.test(u || "") ? u : "";
const mail = i => i + "@classhub.app";
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

const TABS = [
  ["home", "Home"],
  ["ann", "Announcements"],
  ["courses", "Courses"],
  ["pastq", "Past Questions"],
  ["tt", "Timetable"],
  ["req", "Requests"],
  ["ai", "AI Study Assistant"]
];

const wa = m => "https://wa.me/?text=" + encodeURIComponent(m);

const period = () => {
  const t = new Date().toLocaleDateString("en-CA");
  let p = "Before Week 1";

  for (const [l, s] of PERIODS) {
    if (s <= t) p = l;
  }

  return p;
};

const cd = iso => {
  if (!iso) return "";

  const d = new Date(iso) - Date.now();

  if (d <= 0) {
    return '<span class="text-red-500">OVERDUE</span>';
  }

  const dd = Math.floor(d / 864e5);
  const h = Math.floor((d % 864e5) / 36e5);
  const m = Math.floor((d % 36e5) / 6e4);

  return `<span class="${d < 864e5 ? "text-red-400" : "text-green-400"}">${dd}d ${h}h ${m}m left</span>`;
};

let me = null;
let tab = "home";
let mats = [];
let anns = [];
let reqs = [];
let seen = {};
let mode = "login";
let busy = false;
let lastMsg = "";
let q = "";

function authView() {
  $("#app").classList.add("hidden");
  $("#logout").classList.add("hidden");
  $("#userInfo").textContent = "";

  const a = $("#auth");
  const reg = mode === "register";

  a.classList.remove("hidden");

  a.innerHTML = `
    <div class="max-w-sm mx-auto p-6 mt-10 card">
      <h2 class="font-bold text-lg mb-1">
        ${reg ? "Create account" : "Sign in"}
      </h2>

      <p class="text-xs text-gray-500 mb-4">
        Use your 10-digit index number
      </p>

      <input id="fi" inputmode="numeric" maxlength="10"
        placeholder="Index number" class="in">

      ${reg ? '<input id="fn" placeholder="Full name" class="in">' : ""}

      <input id="fp" type="password"
        placeholder="Password (6+ characters)" class="in">

      ${reg
        ? '<input id="fc" placeholder="Course rep code (reps only, leave empty if student)" class="in">'
        : ""}

      <p id="err" class="text-red-400 text-xs mb-2"></p>

      <button id="go" class="btn w-full">
        ${reg ? "Register" : "Sign in"}
      </button>

      <button id="sw" class="w-full text-xs text-gray-400 mt-3">
        ${reg ? "Have an account? Sign in" : "New here? Register"}
      </button>
    </div>
  `;

  $("#sw").onclick = () => {
    mode = reg ? "login" : "register";
    authView();
  };

  $("#go").onclick = submit;
}

async function submit() {
  const i = $("#fi").value.trim();
  const p = $("#fp").value;
  const err = m => $("#err").textContent = m;

  if (!/^\d{10}$/.test(i)) {
    return err("Index must be 10 digits.");
  }

  if (p.length < 6) {
    return err("Password needs 6 or more characters.");
  }

  $("#go").disabled = true;

  if (mode === "login") {
    const { error } = await sb.auth.signInWithPassword({
      email: mail(i),
      password: p
    });

    if (error) {
      err("Wrong index or password.");
      $("#go").disabled = false;
    }

    return;
  }

  const name = $("#fn").value.trim();

  if (!name) {
    $("#go").disabled = false;
    return err("Enter your name.");
  }

  const code = $("#fc").value.trim();
  busy = true;

  const { error } = await sb.auth.signUp({
    email: mail(i),
    password: p,
    options: {
      data: {
        index_number: i,
        name,
        rep_code: code
      }
    }
  });

  busy = false;
  $("#go").disabled = false;

  if (error) {
    return err(
      /already/i.test(error.message)
        ? "This index is already registered. Sign in instead."
        : code
          ? "Wrong rep code for this index."
          : "Could not create the account. Check your index and name."
    );
  }

  const { data } = await sb.auth.getSession();

  if (data.session) {
    boot(data.session.user);
  } else {
    err("Account created. Turn off email confirmation in Supabase, then sign in.");
  }
}

async function boot(u) {
  const { data } = await sb
    .from("profiles")
    .select("*")
    .eq("id", u.id)
    .single();

  if (!data) {
    await sb.auth.signOut();
    return;
  }

  me = data;

  $("#auth").classList.add("hidden");
  $("#app").classList.remove("hidden");
  $("#logout").classList.remove("hidden");
  $("#userInfo").textContent = `${me.name} (${me.role})`;

  load();
}

sb.auth.onAuthStateChange((ev, s) => {
  if (busy) return;

  if (s?.user && !me) boot(s.user);

  if (!s) {
    me = null;
    authView();
  }
});

sb.auth.getSession().then(({ data }) => {
  if (!data.session) authView();
});

$("#logout").onclick = () => sb.auth.signOut();

async function load() {
  if (!me) return;

  const t = n =>
    sb.from(n).select("*").order("created_at", { ascending: false });

  const [m, a, r] = await Promise.all([
    t("materials"),
    t("announcements"),
    t("requests")
  ]);

  mats = m.data || [];
  anns = a.data || [];
  reqs = r.data || [];

  if (me.role === "rep") {
    const v = await sb.from("views").select("material_id");

    seen = {};

    (v.data || []).forEach(x => {
      seen[x.material_id] = (seen[x.material_id] || 0) + 1;
    });
  }

  render();
}

setInterval(load, 30000);

setInterval(() => {
  if (me && tab === "home") render();
}, 60000);

const isRep = () => me?.role === "rep";

const link = m =>
  safeUrl(m.url)
    ? `<a href="${esc(m.url)}" onclick="seenIt('${m.id}')"
         target="_blank" rel="noopener"
         class="bg-white text-black px-3 py-1 rounded-full text-xs">Open</a>`
    : '<span class="text-[11px] text-gray-600">no file</span>';

const shareBtn = m =>
  `<a href="${wa(`New on ClassHub: ${m.course} Week ${m.week} - ${m.title}\n${location.origin}`)}"
      target="_blank" class="text-xs text-green-400 px-2">Share</a>`;

const delBtn = (c, id) =>
  isRep()
    ? `<button onclick="del('${c}','${id}')"
         class="text-xs text-red-400 px-2">Delete</button>`
    : "";

const matRow = m =>
  `<div class="card flex justify-between items-center gap-2">
    <div>
      <p class="font-bold text-sm">${esc(m.course)} - ${esc(m.title)}</p>
      <p class="text-xs text-gray-400">
        Week ${m.week} | ${esc(m.type)} | by ${esc(m.by_name)}
        ${isRep() ? ` | seen by ${seen[m.id] || 0}` : ""}
      </p>
    </div>
    <div class="flex items-center">
      ${link(m)}${shareBtn(m)}${delBtn("materials", m.id)}
    </div>
  </div>`;

const empty = t => `<p class="text-sm text-gray-500">${t}</p>`;
const when = s => s ? new Date(s).toLocaleString() : "just now";

function render() {
  if (!me) return;

  const f = document.activeElement;

  if (
    f &&
    f.closest("#content") &&
    ["INPUT", "SELECT", "TEXTAREA"].includes(f.tagName)
  ) {
    return;
  }

  $("#nav").innerHTML = TABS.map(([k, l]) =>
    `<button class="tab ${tab === k ? "on" : ""}"
      onclick="go('${k}')">${l}</button>`
  ).join("");

  let h = "";

  if (q) {
    const r = mats.filter(m =>
      (m.course + " " + m.title + " " + m.type + " week " + m.week)
        .toLowerCase()
        .includes(q)
    );

    h = `<h2 class="font-bold mb-3">
      ${r.length} result(s) for "${esc(q)}"
    </h2>` + (r.map(matRow).join("") ||
      empty("Nothing found. Try a course code like CICS 111."));
  }

  else if (tab === "home") {
    const due = mats
      .filter(m => m.deadline && new Date(m.deadline) > Date.now())
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

    const d = DAYS[new Date().getDay()];
    const key = TIMETABLE[d] ? d : "MON";

    h = `
      <h2 class="text-2xl font-bold">Welcome, ${esc(me.name)}</h2>
      <p class="text-xs text-indigo-400 mb-1">${period()}</p>

      <p class="text-xs text-gray-500 mb-4">
        ${key === d ? "Today" : "Next class day"} (${key}):
        ${TIMETABLE[key].map(c => c[0] + " " + c[1]).join(" / ")}
      </p>

      <h3 class="font-bold mb-2">Upcoming deadlines</h3>

      ${due.map(m => `
        <div class="card flex justify-between">
          <div>
            <b>${esc(m.course)}</b> - ${esc(m.title)}<br>
            <span class="text-xs text-gray-400">
              ${new Date(m.deadline).toLocaleString()}
            </span>
          </div>
          <div class="text-sm">${cd(m.deadline)}</div>
        </div>
      `).join("") || empty("No upcoming deadlines.")}

      <h3 class="font-bold mt-5 mb-2">Latest uploads</h3>
      ${mats.slice(0, 5).map(matRow).join("") || empty("Nothing uploaded yet.")}

      ${isRep() ? repForm() : ""}
    `;
  }

  else if (tab === "ann") {
    const s = [...anns].sort(
      (a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)
    );

    h = `
      <h2 class="text-xl font-bold mb-3">Announcements</h2>

      ${s.map(a => `
        <div class="card ${a.pinned ? "!border-yellow-700" : ""}">
          ${a.pinned
            ? '<span class="bg-yellow-600 text-[10px] px-2 py-0.5 rounded-full">PINNED</span>'
            : ""}

          <p class="mt-1 text-sm whitespace-pre-wrap">${esc(a.text)}</p>

          <p class="text-[11px] text-gray-500 mt-2">
            ${esc(a.by_name)} | ${when(a.created_at)}
            ${delBtn("announcements", a.id)}
          </p>
        </div>
      `).join("") || empty("No announcements yet.")}

      ${isRep() ? `
        <div class="card">
          <textarea id="annText" rows="3"
            placeholder="New announcement..." class="in"></textarea>

          <label class="text-xs text-gray-400">
            <input type="checkbox" id="annPin"> Pin to top
          </label><br>

          <button onclick="postAnn()" class="btn mt-2">Post</button>
        </div>
      ` : ""}
    `;
  }

  else if (tab === "courses") {
    h = `<h2 class="text-xl font-bold mb-3">Courses</h2>` +
      COURSES.map(c => `
        <div class="card">
          <b class="text-sm">${c.code}</b> ${esc(c.name)}

          <p class="text-[11px] text-gray-400 mb-2">
            ${esc(c.lecturer)}${c.note ? " | " + esc(c.note) : ""}
          </p>

          ${mats.filter(m => m.course === c.code).map(m => `
            <div class="flex justify-between py-1 border-t border-gray-800 text-xs">
              <span>Wk ${m.week} - ${esc(m.title)} (${esc(m.type)})</span>
              ${link(m)}
            </div>
          `).join("") || '<span class="text-xs text-gray-600">No materials yet</span>'}
        </div>
      `).join("");
  }

  else if (tab === "pastq") {
    h = `
      <h2 class="text-xl font-bold mb-3">Past Questions</h2>
      ${mats.filter(m => m.type === "Past Questions").map(matRow).join("") ||
        empty("No past questions yet. Request them in the Requests tab.")}
    `;
  }

  else if (tab === "tt") {
    h = `
      <h2 class="text-xl font-bold mb-1">Timetable</h2>

      <p class="text-xs text-gray-500 mb-3">
        BWAD Level 100, Morning. Provisional. FREN 171 and African Studies
        are on campus in weeks 4 and 8 only.
      </p>

      ${Object.keys(TIMETABLE).map(d => `
        <div class="card ${d === DAYS[new Date().getDay()] ? "!border-indigo-500" : ""}">
          <b class="text-sm">${d}</b>
          ${TIMETABLE[d].map(c => `
            <p class="text-xs py-1 border-t border-gray-800 mt-1">
              <b>${c[0]}</b> ${esc(c[1])}
            </p>
          `).join("")}
        </div>
      `).join("")}
    `;
  }

  else if (tab === "req") {
    h = `
      <h2 class="text-xl font-bold mb-3">Requests</h2>

      <div class="card">
        <input id="reqText" maxlength="300"
          placeholder="Missing slides or past questions? Ask here"
          class="in">
        <button onclick="postReq()" class="btn">Send request</button>
      </div>

      ${reqs.map(r => `
        <div class="card">
          <p class="text-sm">${esc(r.text)}</p>
          <p class="text-[11px] text-gray-500">
            ${esc(r.by_name)} | ${when(r.created_at)}
            ${delBtn("requests", r.id)}
          </p>
        </div>
      `).join("") || empty("No requests.")}
    `;
  }

  // AI Study Assistant page
  else if (tab === "ai") {
    h = `
      <section class="ai-study">
        <h2 class="text-2xl font-bold mb-2">AI Study Assistant</h2>

        <p class="text-sm text-gray-400 mb-4">
          Your personal study companion for BWAD Level 100.
          Ask questions, simplify difficult topics, summarise notes,
          or practise with quizzes.
        </p>

        <div class="card">
          <label for="studyMode" class="block text-sm font-semibold mb-2">
            What would you like help with?
          </label>

          <select id="studyMode" class="in">
            <option value="ask">Ask a question</option>
            <option value="summarize">Summarise my notes</option>
            <option value="quiz">Generate a practice quiz</option>
          </select>

          <label for="studyQuestion" class="block text-sm font-semibold mb-2 mt-3">
            Your question or instructions
          </label>

          <textarea id="studyQuestion" class="in" rows="3" maxlength="4000"
            placeholder="Example: Explain variables in JavaScript in simple terms."></textarea>

          <label for="studyNotes" class="block text-sm font-semibold mb-2 mt-3">
            Study notes (optional)
          </label>

          <textarea id="studyNotes" class="in" rows="5" maxlength="12000"
            placeholder="Paste your lecture notes here..."></textarea>

          <button id="askAI" type="button" class="btn w-full mt-3">
            Ask AI Assistant
          </button>

          <p id="aiStatus" class="text-sm text-gray-400 mt-3"
            role="status" aria-live="polite"></p>

          <div id="aiAnswer" class="ai-answer mt-4" aria-live="polite"></div>
        </div>

        <p class="text-xs text-gray-500 mt-3">
          AI can make mistakes. Verify important information with your
          lecturers and course materials. Do not paste passwords or
          sensitive personal information.
        </p>
      </section>
    `;
  }

  $("#content").innerHTML = h;
}

function repForm() {
  return `
    <div class="card !border-indigo-900 mt-6">
      <h3 class="font-bold mb-2">Upload center (reps only)</h3>

      <select id="cCode" class="in">
        ${COURSES.map(c =>
          `<option value="${c.code}">${c.code} - ${esc(c.name)}</option>`
        ).join("")}
      </select>

      <div class="grid grid-cols-2 gap-2">
        <select id="cWeek" class="in">
          ${Array.from({ length: 10 }, (_, i) =>
            `<option value="${i + 1}">Week ${i + 1}</option>`
          ).join("")}
        </select>

        <select id="cType" class="in">
          <option>Slides</option>
          <option>Assignment</option>
          <option>Past Questions</option>
          <option>Notes</option>
        </select>
      </div>

      <input id="cTitle" placeholder="Title (e.g. Variables and Data Types)" class="in">

      <label class="text-xs text-gray-400">Deadline (optional)</label>
      <input id="cDl" type="datetime-local" class="in">

      <label class="text-xs text-gray-400">File (max 25MB)</label>
      <input id="cFile" type="file" class="in">

      <input id="cLink" placeholder="Or paste a Google Drive / https link" class="in">

      <button id="pb" onclick="postMat()" class="btn w-full">Post</button>

      ${lastMsg ? `
        <div class="mt-3 bg-black p-3 rounded-xl text-xs whitespace-pre-wrap">
          ${esc(lastMsg)}
        </div>
        <a href="${wa(lastMsg)}" target="_blank"
          class="inline-block mt-2 bg-green-600 px-3 py-1 rounded-full text-xs">
          Share to WhatsApp
        </a>
      ` : ""}
    </div>
  `;
}

window.go = k => {
  tab = k;
  q = "";
  $("#search").value = "";
  render();
};

$("#search").oninput = e => {
  q = e.target.value.trim().toLowerCase();
  render();
};

window.seenIt = id => {
  sb.from("views").insert({ material_id: id }).then(() => {});
};

window.del = async (c, id) => {
  if (!confirm("Delete this?")) return;

  const { error } = await sb.from(c).delete().eq("id", id);

  if (error) alert(error.message);

  load();
};

window.postAnn = async () => {
  const t = $("#annText").value.trim();

  if (!t) return;

  const { error } = await sb.from("announcements").insert({
    text: t,
    pinned: $("#annPin").checked
  });

  if (error) alert(error.message);

  load();
};

window.postReq = async () => {
  const t = $("#reqText").value.trim();

  if (!t) return;

  const { error } = await sb.from("requests").insert({ text: t });

  if (error) alert(error.message);

  load();
};

window.postMat = async () => {
  const b = $("#pb");
  const course = $("#cCode").value;
  const week = +$("#cWeek").value;
  const type = $("#cType").value;
  const title = $("#cTitle").value.trim() || `Week ${week} ${type}`;
  const dl = $("#cDl").value;
  const file = $("#cFile").files[0];

  let url = $("#cLink").value.trim();

  b.disabled = true;
  b.textContent = "Posting...";

  try {
    if (file) {
      if (file.size > 25e6) {
        throw Error("File is over 25MB.");
      }

      const path =
        `${Date.now()}_${file.name.replace(/[^\w.-]/g, "_")}`;

      const { error } = await sb.storage
        .from("materials")
        .upload(path, file);

      if (error) throw error;

      url = sb.storage.from("materials").getPublicUrl(path).data.publicUrl;
    }

    if (url && !safeUrl(url)) {
      throw Error("Link must start with https://");
    }

    const { error } = await sb.from("materials").insert({
      course,
      week,
      type,
      title,
      url: url || null,
      deadline: dl ? new Date(dl).toISOString() : null
    });

    if (error) throw error;

    lastMsg =
      `New on ClassHub: ${course} Week ${week} - ${type}: ${title}` +
      `${dl ? `\nDeadline: ${new Date(dl).toLocaleString()}` : ""}` +
      `\n${location.origin}`;

  } catch (e) {
    alert("Failed: " + e.message);
  }

  b.disabled = false;
  b.textContent = "Post";

  await load();
};
