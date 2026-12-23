import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import {
  SUPABASE_URL,
  SUPABASE_KEY,
  COURSES,
  COURSE_MAP,
  TIMETABLE,
  AI_STARTERS,
  getRoomForWeek,
  getCurrentPeriodInfo
} from "./config.js";
import {
  PREVIEW_USER,
  PREVIEW_MATERIALS,
  PREVIEW_ANNOUNCEMENTS,
  PREVIEW_REQUESTS,
  buildPreviewAiAnswer
} from "./preview-data.js";

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
window.classHubSupabase = sb;
window.classHubPreviewAI = buildPreviewAiAnswer;

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));
const safeUrl = (u) => /^https?:\/\//.test(String(u || "").trim()) ? String(u).trim() : "";
const wa = (m) => "https://wa.me/?text=" + encodeURIComponent(m);
const mail = (i) => `${i}${String.fromCharCode(64)}classhub.app`;
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MAT_TYPES = ["All", "Slides", "Assignment", "Past Questions", "Notes"];

const STORAGE = {
  theme: "classhub-theme",
  saved: "classhub-saved-mats",
  studied: "classhub-studied-mats",
  seenAnns: "classhub-seen-anns",
  pomodoroSessions: "classhub-focus-sessions"
};

function readJsonSet(key) {
  try {
    const arr = JSON.parse(localStorage.getItem(key) || "[]");
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function writeJsonSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    /* ignore storage quota errors */
  }
}

function readNum(key) {
  try {
    return Math.max(0, Number(localStorage.getItem(key) || 0) || 0);
  } catch {
    return 0;
  }
}

// App State
let me = null;
let isPreview = false;
let tab = "home";
let selectedCourse = null;
let matFilter = "All";
let pqCourseFilter = "All";
let ttWeek = getCurrentPeriodInfo().week;
let mats = [];
let anns = [];
let reqs = [];
let seen = {};
let authMode = "login";
let busy = false;
let lastMsg = "";
let query = "";
let activeAiMode = "ask";
let activeAiCourse = "";
let activeAiQuestion = "";
let activeAiNotes = "";
let activeAiAnswer = "";

const savedIds = readJsonSet(STORAGE.saved);
const studiedIds = readJsonSet(STORAGE.studied);
const seenAnnIds = readJsonSet(STORAGE.seenAnns);
let focusSessions = readNum(STORAGE.pomodoroSessions);

// Focus Timer State
let timerMode = "focus"; // focus | break
let timerRemaining = 25 * 60;
let timerInterval = null;

// Modals & Toast helpers
let _confirmAction = null;

function showToast(msg, type = "info") {
  const stack = $("#toastStack");
  if (!stack) return;
  const el = document.createElement("div");
  el.className = "toast" + (type === "error" ? " is-error" : type === "success" ? " is-success" : "");
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(8px)";
    el.style.transition = "opacity 0.2s ease, transform 0.2s ease";
    setTimeout(() => el.remove(), 220);
  }, 3200);
}
window.showToast = showToast;

function showConfirm(title, msg, onOk, okLabel = "Confirm") {
  $("#confirmTitle").textContent = title;
  $("#confirmText").textContent = msg;
  $("#confirmOk").textContent = okLabel;
  _confirmAction = onOk;
  $("#appConfirm").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeConfirm() {
  $("#appConfirm").classList.add("hidden");
  document.body.style.overflow = "";
  _confirmAction = null;
}

function showAlert(msg, title = "Notice") {
  $("#alertTitle").textContent = title;
  $("#alertText").textContent = msg;
  $("#appAlert").classList.remove("hidden");
}

function closeAlert() {
  $("#appAlert").classList.add("hidden");
}

// Theme switcher
const ICON_SUN = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
const ICON_MOON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

function syncThemeButton() {
  const dark = document.documentElement.dataset.theme === "dark";
  const btn = $("#themeToggle");
  if (!btn) return;
  btn.innerHTML = dark ? ICON_SUN : ICON_MOON;
  btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  btn.title = dark ? "Switch to daylight theme" : "Switch to study-night theme";
}

$("#themeToggle")?.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(STORAGE.theme, next);
  } catch { /* ignore */ }
  syncThemeButton();
});
syncThemeButton();

// Formatting helpers
const isRep = () => !isPreview && me?.role === "rep";
const when = (s) => s ? new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "Just now";
const timeAgo = (s) => {
  if (!s) return "Just now";
  const diff = Math.floor((Date.now() - new Date(s).getTime()) / 1000);
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  const days = Math.floor(diff / 86400);
  return days === 1 ? "1d ago" : `${days}d ago`;
};

function countdownTag(iso) {
  if (!iso) return "";
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return `<span class="tag tag-danger">Overdue</span>`;
  const d = Math.floor(diff / 864e5);
  const h = Math.floor((diff % 864e5) / 36e5);
  const m = Math.floor((diff % 36e5) / 6e4);
  const cls = diff < 864e5 * 2 ? "tag-danger" : diff < 864e5 * 5 ? "tag-amber" : "tag-success";
  const label = d > 0 ? `${d}d ${h}h left` : `${h}h ${m}m left`;
  return `<span class="tag ${cls}">${label}</span>`;
}

function formatTimer(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.65);
  } catch { /* silent fallback */ }
}

function getTabs() {
  const unreadAnns = anns.filter((a) => !seenAnnIds.has(String(a.id))).length;
  const list = [
    ["home", "Home", 0],
    ["courses", "Courses", 0],
    ["pastq", "Past Questions", 0],
    ["tt", "Timetable", 0],
    ["ai", "AI Study", 0],
    ["ann", "Announcements", unreadAnns],
    ["req", "Requests", 0]
  ];
  if (isRep()) list.push(["upload", "Upload Centre", 0]);
  return list;
}

// ==========================================================================
// Authentication & Preview Mode
// ==========================================================================

function setHeaderUser() {
  const info = $("#userInfo");
  if (!me) {
    info.classList.add("hidden");
    info.innerHTML = "";
    $("#logout").classList.add("hidden");
    $("#previewBanner").classList.add("hidden");
    return;
  }
  info.classList.remove("hidden");
  info.innerHTML = `<span class="user-name">${esc(me.name)}</span><span class="role-tag">${esc(isPreview ? "Preview" : me.role)}</span>`;
  $("#logout").classList.toggle("hidden", isPreview);
  $("#previewBanner").classList.toggle("hidden", !isPreview);
}

function authView() {
  window.classHubPreviewMode = false;
  $("#app").classList.add("hidden");
  setHeaderUser();
  const a = $("#auth");
  const reg = authMode === "register";
  a.classList.remove("hidden");
  a.innerHTML = `
    <div class="auth-page">
      <div class="auth-frame">
        <div class="auth-visual">
          <img src="./assets/study-hero.jpg" alt="Calm modern university study desk">
          <div class="auth-visual-content">
            <div class="auth-kicker">GCTU &middot; Level 100 Morning</div>
            <h1>Everything you need to study, neatly in one hub.</h1>
            <p>Slides, past questions, room-aware timetables, pinned notices, and an AI study tutor organized around your real BWAD courses.</p>
            <div class="auth-highlights">
              <div><strong>7</strong><span>BWAD Courses</span></div>
              <div><strong>10 wks</strong><span>Room Tracker</span></div>
              <div><strong>AI Lab</strong><span>Notes &amp; Quiz</span></div>
            </div>
          </div>
        </div>

        <div class="auth-panel">
          <h2>${reg ? "Create student account" : "Sign in to ClassHub"}</h2>
          <p class="auth-subtitle">Use your 10-digit GCTU index number to sync class resources.</p>

          <form id="authForm" novalidate>
            <div class="field">
              <label for="fi" class="field-label">Index number</label>
              <input id="fi" inputmode="numeric" maxlength="10" placeholder="e.g. 1234567890" class="in" autocomplete="username">
            </div>

            ${reg ? `
              <div class="field">
                <label for="fn" class="field-label">Full name</label>
                <input id="fn" placeholder="Your full name" class="in" autocomplete="name">
              </div>
            ` : ""}

            <div class="field">
              <label for="fp" class="field-label">Password <span class="field-hint">6+ characters</span></label>
              <div class="pw-wrap">
                <input id="fp" type="password" placeholder="Enter your password" class="in" autocomplete="${reg ? "new-password" : "current-password"}">
                <button id="pwToggle" type="button" class="pw-toggle" aria-label="Show password">Show</button>
              </div>
            </div>

            ${reg ? `
              <div class="field">
                <label for="fc" class="field-label">Course rep code <span class="field-hint">Optional</span></label>
                <input id="fc" placeholder="Only for authorised course reps" class="in">
              </div>
            ` : ""}

            <p id="err" class="form-error" role="alert"></p>

            <button id="go" type="submit" class="btn" style="width:100%">${reg ? "Create account" : "Sign in"}</button>
          </form>

          <div class="auth-divider">or explore first</div>

          <button id="previewBtn" type="button" class="btn btn-secondary" style="width:100%">Explore live preview</button>

          <div class="auth-switch">
            ${reg ? "Already have an account?" : "New to ClassHub?"}
            <button id="sw" type="button">${reg ? "Sign in" : "Register"}</button>
          </div>
        </div>
      </div>
    </div>
  `;

  $("#sw").addEventListener("click", () => {
    authMode = reg ? "login" : "register";
    authView();
  });

  $("#pwToggle").addEventListener("click", () => {
    const fp = $("#fp");
    const showing = fp.type === "text";
    fp.type = showing ? "password" : "text";
    $("#pwToggle").textContent = showing ? "Show" : "Hide";
  });

  $("#previewBtn").addEventListener("click", enterPreviewMode);
  $("#authForm").addEventListener("submit", submitAuth);
}

function enterPreviewMode() {
  isPreview = true;
  window.classHubPreviewMode = true;
  me = { ...PREVIEW_USER };
  mats = [...PREVIEW_MATERIALS];
  anns = [...PREVIEW_ANNOUNCEMENTS];
  reqs = [...PREVIEW_REQUESTS];
  seen = {};
  tab = "home";
  selectedCourse = null;
  $("#auth").classList.add("hidden");
  $("#app").classList.remove("hidden");
  setHeaderUser();
  render();
  showToast("Exploring ClassHub in read-only Preview Mode.", "success");
}

function exitPreviewMode() {
  isPreview = false;
  window.classHubPreviewMode = false;
  me = null;
  mats = [];
  anns = [];
  reqs = [];
  authView();
}

async function submitAuth(e) {
  e.preventDefault();
  const i = $("#fi").value.trim();
  const p = $("#fp").value;
  const err = (m) => { $("#err").textContent = m; };
  err("");

  if (!/^\d{10}$/.test(i)) return err("Index number must be exactly 10 digits.");
  if (p.length < 6) return err("Password must be at least 6 characters.");

  const btn = $("#go");
  btn.disabled = true;
  btn.textContent = authMode === "login" ? "Signing in..." : "Creating account...";
  let signupEmail = "";

  try {
    if (authMode === "login") {
      const { error } = await sb.auth.signInWithPassword({ email: mail(i), password: p });
      if (error) {
        err("Wrong index number or password.");
        btn.disabled = false;
        btn.textContent = "Sign in";
      }
      return;
    }

    const name = $("#fn").value.trim();
    if (!name) {
      btn.disabled = false;
      btn.textContent = "Create account";
      return err("Please enter your full name.");
    }

    const code = $("#fc").value.trim();
    signupEmail = mail(i);
    console.info("Supabase signup email:", signupEmail);
    busy = true;
    const { data: signupData, error } = await sb.auth.signUp({
      email: signupEmail,
      password: p,
      options: { data: { index_number: i, full_name: name, rep_code: code } }
    });
    busy = false;

    if (error) {
      btn.disabled = false;
      btn.textContent = "Create account";
      console.error("Supabase signup failed:", {
        email: signupEmail,
        message: error.message,
        code: error.code,
        status: error.status,
        error
      });
      if (/already|duplicate|unique/i.test(`${error.message} ${error.code || ""}`)) {
        err("This index number already has an account, login instead. ");
        const loginLink = document.createElement("a");
        loginLink.href = "#login";
        loginLink.textContent = "Login";
        loginLink.addEventListener("click", (event) => {
          event.preventDefault();
          authMode = "login";
          authView();
        });
        $("#err").append(loginLink);
        return;
      }
      return err([
        error.message,
        error.code && `code: ${error.code}`,
        error.status && `status: ${error.status}`
      ].filter(Boolean).join(" · "));
    }

    if (signupData.user) {
      const { error: profileError } = await sb.from("profiles").upsert({
        id: signupData.user.id,
        index_number: i,
        name,
        role: "student"
      }, { onConflict: "id", ignoreDuplicates: true });
      if (profileError) {
        console.error("Profile creation after signup failed:", {
          userId: signupData.user.id,
          email: signupEmail,
          message: profileError.message,
          code: profileError.code,
          status: profileError.status,
          error: profileError
        });
      }
    }

    const { data } = await sb.auth.getSession();
    if (data.session) {
      await boot(data.session.user);
    } else {
      btn.disabled = false;
      btn.textContent = "Create account";
      err("Account created. Disable email confirmation in Supabase, then sign in.");
    }
  } catch (ex) {
    busy = false;
    btn.disabled = false;
    btn.textContent = authMode === "login" ? "Sign in" : "Create account";
    if (authMode === "register") {
      console.error("Supabase signup request failed:", {
        email: signupEmail,
        message: ex.message,
        code: ex.code,
        status: ex.status,
        error: ex
      });
      err([
        ex.message || "Signup request failed.",
        ex.code && `code: ${ex.code}`,
        ex.status && `status: ${ex.status}`
      ].filter(Boolean).join(" · "));
    } else {
      err("Connection error. Check your internet and try again.");
    }
  }
}

async function boot(user) {
  isPreview = false;
  window.classHubPreviewMode = false;
  const { data, error } = await sb.from("profiles").select("*").eq("id", user.id).single();
  if (error || !data) {
    await sb.auth.signOut();
    return;
  }
  me = { ...data, name: data.name || data.full_name };
  $("#auth").classList.add("hidden");
  $("#app").classList.remove("hidden");
  setHeaderUser();
  await load();
}

sb.auth.onAuthStateChange((_ev, s) => {
  if (busy || isPreview) return;
  if (s?.user && !me) boot(s.user);
  if (!s && !isPreview) {
    me = null;
    authView();
  }
});

sb.auth.getSession().then(({ data }) => {
  if (!data.session && !isPreview) authView();
});

$("#logout").addEventListener("click", () => {
  showConfirm("Sign out?", "You can sign back in anytime with your 10-digit index number.", () => {
    sb.auth.signOut();
  }, "Sign out");
});

$("#exitPreviewBtn").addEventListener("click", exitPreviewMode);
$("#brandHome").addEventListener("click", () => {
  if (!me) return;
  switchTab("home");
});

async function load() {
  if (!me || isPreview) return;
  try {
    const fetchTable = (name) => sb.from(name).select("*").order("created_at", { ascending: false });
    const [m, a, r] = await Promise.all([
      fetchTable("materials"),
      fetchTable("announcements"),
      fetchTable("requests")
    ]);
    if (m.error) throw m.error;
    if (a.error) throw a.error;
    if (r.error) throw r.error;

    mats = m.data || [];
    anns = a.data || [];
    reqs = r.data || [];

    if (isRep()) {
      const v = await sb.from("views").select("material_id");
      seen = {};
      (v.data || []).forEach((x) => {
        seen[x.material_id] = (seen[x.material_id] || 0) + 1;
      });
    }
    render();
  } catch (err) {
    console.warn("Data sync error:", err);
    showToast("Could not refresh latest data. Showing cached view.", "error");
    render();
  }
}

setInterval(() => {
  if (me && !isPreview) load();
}, 45000);

setInterval(() => {
  if (me && tab === "home" && !query) render();
}, 60000);

// ==========================================================================
// Reader Modal
// ==========================================================================

const PDFJS_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs";
let pdfjsModulePromise;
let readerPdfGeneration = 0;
let readerPdfLoadingTask = null;
let readerPdfDocument = null;
let readerPdfRenderTask = null;
let readerPdfRenderGeneration = 0;
let readerPdfPage = 1;
let readerPdfScale = 1;

function getReaderFileType(url, mat) {
  let urlPath = "";
  try {
    urlPath = new URL(url).pathname.toLowerCase();
  } catch {
    return "";
  }
  const title = String(mat.title || "").toLowerCase();
  const extension = [urlPath, title]
    .map((value) => value.match(/\.(pdf|pptx?|docx?|xlsx?|csv)$/)?.[1])
    .find(Boolean);
  if (extension === "pdf") return "pdf";
  return extension ? "google-docs" : "";
}

function getMaterialFilename(url, fallback = "classhub-material") {
  try {
    const encodedName = new URL(url).pathname.split("/").pop();
    const filename = decodeURIComponent(encodedName || "");
    if (filename) return filename.replace(/[\\/:*?"<>|]/g, "_");
  } catch {
    // Fall back to the material title when the URL has no usable filename.
  }
  return String(fallback).replace(/[\\/:*?"<>|]/g, "_");
}

async function downloadMaterial(url, filename, button) {
  button.disabled = true;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Download failed (${response.status}).`);
    const file = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = file;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(file), 60_000);
  } catch (error) {
    console.error("Material download error:", error);
    showToast("Could not download this file. Check your connection and try again.", "error");
  } finally {
    button.disabled = false;
  }
}

function getPdfJs() {
  if (!pdfjsModulePromise) {
    pdfjsModulePromise = import(PDFJS_URL).then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
      return pdfjs;
    }).catch((error) => {
      pdfjsModulePromise = null;
      throw error;
    });
  }
  return pdfjsModulePromise;
}

function showPdfReaderError(message) {
  const status = $("#readerPdfStatus");
  if (status) {
    status.classList.remove("hidden");
    status.innerHTML = `<span>${esc(message)}</span>`;
  }
  $("#readerPdfCanvasWrap")?.classList.add("hidden");
}

async function renderReaderPdfPage(generation = readerPdfGeneration) {
  if (generation !== readerPdfGeneration || !readerPdfDocument) return;
  const renderGeneration = ++readerPdfRenderGeneration;
  const canvas = $("#readerPdfCanvas");
  const wrap = $("#readerPdfCanvasWrap");
  const status = $("#readerPdfStatus");
  const pageStatus = $("#readerPdfPageStatus");
  const previous = $("#readerPdfPrev");
  const next = $("#readerPdfNext");
  if (!canvas || !wrap || !status || !pageStatus || !previous || !next) return;

  readerPdfRenderTask?.cancel();
  wrap.classList.add("hidden");
  status.classList.remove("hidden");
  status.innerHTML = `<span class="reader-pdf-spinner" aria-hidden="true"></span><span>Loading page ${readerPdfPage}…</span>`;
  try {
    const pageNumber = readerPdfPage;
    const page = await readerPdfDocument.getPage(pageNumber);
    if (generation !== readerPdfGeneration || renderGeneration !== readerPdfRenderGeneration) return;
    const baseViewport = page.getViewport({ scale: 1 });
    const availableWidth = Math.max(280, ($("#readerBody")?.clientWidth || wrap.clientWidth) - 32);
    const fitScale = Math.min(1.5, availableWidth / baseViewport.width);
    const viewport = page.getViewport({ scale: fitScale * readerPdfScale });
    const outputScale = window.devicePixelRatio || 1;
    const context = canvas.getContext("2d");
    canvas.width = Math.floor(viewport.width * outputScale);
    canvas.height = Math.floor(viewport.height * outputScale);
    canvas.style.width = `${viewport.width}px`;
    readerPdfRenderTask = page.render({
      canvasContext: context,
      viewport,
      transform: outputScale === 1 ? null : [outputScale, 0, 0, outputScale, 0, 0]
    });
    await readerPdfRenderTask.promise;
    if (generation !== readerPdfGeneration || renderGeneration !== readerPdfRenderGeneration) return;
    status.classList.add("hidden");
    wrap.classList.remove("hidden");
    pageStatus.textContent = `Page ${pageNumber} of ${readerPdfDocument.numPages}`;
    previous.disabled = pageNumber <= 1;
    next.disabled = pageNumber >= readerPdfDocument.numPages;
  } catch (error) {
    if (error?.name === "RenderingCancelledException" || generation !== readerPdfGeneration || renderGeneration !== readerPdfRenderGeneration) return;
    console.error("PDF rendering error:", error);
    showPdfReaderError("This PDF could not be displayed. Check the file URL and access permissions, then try again.");
  }
}

async function loadReaderPdf(url) {
  const generation = ++readerPdfGeneration;
  const status = $("#readerPdfStatus");
  const wrap = $("#readerPdfCanvasWrap");
  try {
    const pdfjs = await getPdfJs();
    if (generation !== readerPdfGeneration) return;
    readerPdfLoadingTask = pdfjs.getDocument({ url });
    readerPdfDocument = await readerPdfLoadingTask.promise;
    if (generation !== readerPdfGeneration) return;
    readerPdfPage = 1;
    await renderReaderPdfPage(generation);
  } catch (error) {
    if (generation !== readerPdfGeneration) return;
    console.error("PDF loading error:", error);
    if (status) status.classList.remove("hidden");
    wrap?.classList.add("hidden");
    showPdfReaderError("This PDF could not be loaded. Check the file URL and access permissions, then try again.");
  }
}

function clearReaderPdf() {
  readerPdfGeneration += 1;
  readerPdfRenderGeneration += 1;
  readerPdfRenderTask?.cancel();
  readerPdfRenderTask = null;
  if (readerPdfLoadingTask) {
    readerPdfLoadingTask.destroy().catch((error) => console.warn("PDF cleanup error:", error));
  }
  readerPdfLoadingTask = null;
  readerPdfDocument = null;
  readerPdfPage = 1;
  readerPdfScale = 1;
}

function openReaderForMaterial(mat) {
  clearReaderPdf();
  const modal = $("#readerModal");
  const body = $("#readerBody");
  const toolbar = $("#readerToolbar");
  const url = safeUrl(mat.url);
  const fileType = url ? getReaderFileType(url, mat) : "";
  const idStr = String(mat.id);
  const isSaved = savedIds.has(idStr);
  const isDone = studiedIds.has(idStr);

  $("#readerTitle").textContent = mat.title;
  $("#readerMeta").textContent = `${mat.course} · Week ${mat.week} · ${mat.type}`;

  toolbar.innerHTML = `
    ${fileType === "pdf" ? `
      <div class="reader-pdf-controls" aria-label="PDF page controls">
        <button id="readerPdfPrev" type="button" class="btn btn-sm btn-secondary" data-action="reader-pdf-prev" aria-label="Previous page" disabled>Prev</button>
        <span id="readerPdfPageStatus" class="reader-pdf-page-status" aria-live="polite">Loading pages…</span>
        <button id="readerPdfNext" type="button" class="btn btn-sm btn-secondary" data-action="reader-pdf-next" aria-label="Next page" disabled>Next</button>
        <button type="button" class="btn btn-sm btn-secondary" data-action="reader-zoom-out" aria-label="Zoom out">−</button>
        <button type="button" class="btn btn-sm btn-secondary" data-action="reader-zoom-in" aria-label="Zoom in">+</button>
      </div>
    ` : ""}
    <button type="button" class="btn btn-sm ${isDone ? "btn-secondary" : ""}" data-action="toggle-studied" data-id="${esc(idStr)}" data-in-reader="1">
      ${isDone ? "Marked studied" : "Mark as studied"}
    </button>
    <button type="button" class="btn btn-sm btn-secondary" data-action="toggle-save" data-id="${esc(idStr)}" data-in-reader="1">
      ${isSaved ? "Saved" : "Save for later"}
    </button>
    ${url ? `
      <button type="button" class="btn btn-sm btn-secondary" data-action="download-material" data-url="${esc(url)}" data-filename="${esc(getMaterialFilename(url, mat.title))}">Download</button>
      <a href="${esc(wa(`Check this on ClassHub: ${mat.course} - ${mat.title}\n${url}`))}" target="_blank" rel="noopener" class="btn btn-sm btn-wa">Share on WhatsApp</a>
    ` : ""}
    <button type="button" class="btn btn-sm btn-ghost" data-action="ask-ai-about" data-course="${esc(mat.course)}" data-title="${esc(mat.title)}">Ask AI about this</button>
  `;

  if (url) {
    if (fileType === "pdf") {
      body.innerHTML = `
        <div id="readerPdfStatus" class="reader-pdf-status" role="status" aria-live="polite">
          <span class="reader-pdf-spinner" aria-hidden="true"></span>
          <span>Loading PDF…</span>
        </div>
        <div id="readerPdfCanvasWrap" class="reader-pdf-canvas-wrap hidden">
          <canvas id="readerPdfCanvas" aria-label="${esc(mat.title)} page"></canvas>
        </div>
      `;
      loadReaderPdf(url);
      let touchStartX = null;
      body.ontouchstart = (event) => {
        touchStartX = event.changedTouches[0]?.clientX ?? null;
      };
      body.ontouchend = (event) => {
        if (touchStartX === null || !readerPdfDocument) return;
        const distance = event.changedTouches[0]?.clientX - touchStartX;
        touchStartX = null;
        if (Math.abs(distance) < 50) return;
        readerPdfPage = Math.max(1, Math.min(readerPdfDocument.numPages, readerPdfPage + (distance < 0 ? 1 : -1)));
        renderReaderPdfPage();
      };
    } else if (fileType === "google-docs") {
      body.ontouchstart = null;
      body.ontouchend = null;
      const viewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`;
      body.innerHTML = `<iframe src="${esc(viewerUrl)}" class="reader-iframe" title="${esc(mat.title)}" loading="eager"></iframe>`;
    } else {
      body.ontouchstart = null;
      body.ontouchend = null;
      body.innerHTML = `
        <div class="reader-pdf-status" role="status">
          <span>This file type cannot be previewed in the reader. Use Download to save the file.</span>
        </div>
      `;
    }
    if (!isPreview && mat.id) {
      sb.from("views").insert({ material_id: mat.id }).then(() => {}, () => {});
    }
  } else {
    body.ontouchstart = null;
    body.ontouchend = null;
    body.innerHTML = `
      <div class="reader-sample">
        <span class="tag tag-accent">${esc(mat.course)} &middot; Week ${esc(mat.week)} &middot; ${esc(mat.type)}</span>
        <h2>${esc(mat.title)}</h2>
        <div class="reader-sample-text">${esc(mat.previewSummary || "No file was attached to this item yet. Ask your course rep to upload the PDF or paste a Google Drive link.")}</div>
        <div style="margin-top:1.5rem;padding-top:1rem;border-top:1px solid var(--line);font-size:0.82rem;color:var(--ink-muted)">
          ${isPreview ? "Sample summary shown in Preview Mode. Real PDFs open directly in this reader when signed in." : "Tip: Use the Ask AI button above to generate explanations or practice questions on this topic."}
        </div>
      </div>
    `;
  }

  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeReader() {
  clearReaderPdf();
  $("#readerModal").classList.add("hidden");
  $("#readerBody").innerHTML = "";
  $("#readerBody").ontouchstart = null;
  $("#readerBody").ontouchend = null;
  $("#readerToolbar").innerHTML = "";
  document.body.style.overflow = "";
}

// ==========================================================================
// Rendering Components
// ==========================================================================

function renderMaterialRow(m) {
  const idStr = String(m.id);
  const url = safeUrl(m.url);
  const isSaved = savedIds.has(idStr);
  const isDone = studiedIds.has(idStr);
  const canOpen = Boolean(url || m.previewSummary);
  const course = COURSE_MAP[m.course];

  return `
    <article class="mat-row ${isDone ? "is-studied" : ""}">
      <div class="mat-main">
        <div class="mat-badges">
          <span class="tag tag-code" style="border-left:3px solid ${esc(course?.accent || "var(--accent)")};padding-left:0.45rem">${esc(m.course)}</span>
          <span class="tag">Wk ${esc(m.week)}</span>
          <span class="tag ${m.type === "Past Questions" ? "tag-amber" : m.type === "Assignment" ? "tag-accent" : ""}">${esc(m.type)}</span>
          ${isDone ? `<span class="tag tag-success">Studied</span>` : ""}
          ${m.deadline ? countdownTag(m.deadline) : ""}
        </div>
        <h3 class="mat-title">${esc(m.title)}</h3>
        <div class="mat-meta">
          <span>${esc(m.by_name || "Course Rep")}</span>
          <span>${timeAgo(m.created_at)}</span>
          ${isRep() ? `<span>${seen[m.id] || 0} views</span>` : ""}
        </div>
      </div>

      <div class="mat-actions">
        ${canOpen
          ? `<button type="button" class="btn btn-sm" data-action="open-reader" data-id="${esc(idStr)}">${url ? "Read" : "Summary"}</button>`
          : `<span class="tag">No file</span>`}
        <button type="button" class="icon-btn ${isDone ? "is-done" : ""}" data-action="toggle-studied" data-id="${esc(idStr)}" title="${isDone ? "Unmark studied" : "Mark as studied"}" aria-label="${isDone ? "Unmark studied" : "Mark as studied"}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </button>
        <button type="button" class="icon-btn ${isSaved ? "active" : ""}" data-action="toggle-save" data-id="${esc(idStr)}" title="${isSaved ? "Remove bookmark" : "Save for later"}" aria-label="${isSaved ? "Remove bookmark" : "Save for later"}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>
        </button>
        ${url ? `<button type="button" class="icon-btn" data-action="download-material" data-url="${esc(url)}" data-filename="${esc(getMaterialFilename(url, m.title))}" title="Download file" aria-label="Download file"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button>` : ""}
        <a href="${esc(wa(`New on ClassHub: ${m.course} Week ${m.week} - ${m.title}\n${location.origin}`))}" target="_blank" rel="noopener" class="btn btn-sm btn-ghost" style="color:var(--whatsapp)">Share</a>
        ${isRep() ? `<button type="button" class="btn btn-sm btn-ghost" style="color:var(--danger)" data-action="delete-item" data-table="materials" data-id="${esc(idStr)}">Delete</button>` : ""}
      </div>
    </article>
  `;
}

function emptyState(title, desc) {
  return `<div class="empty-state"><strong>${esc(title)}</strong><p>${esc(desc)}</p></div>`;
}

function renderSearchView() {
  const lower = query.toLowerCase();
  const matched = mats.filter((m) => {
    if (matFilter !== "All" && m.type !== matFilter) return false;
    const hay = `${m.course} ${m.title} ${m.type} week ${m.week} ${COURSE_MAP[m.course]?.name || ""} ${COURSE_MAP[m.course]?.lecturer || ""}`.toLowerCase();
    return hay.includes(lower);
  });

  const matchedCourses = COURSES.filter((c) =>
    `${c.code} ${c.name} ${c.lecturer} ${c.category}`.toLowerCase().includes(lower)
  );

  return `
    <div class="view-enter">
      <div class="page-head">
        <div>
          <h1 class="page-title">Search results for "${esc(query)}"</h1>
          <p class="page-desc">${matched.length} material${matched.length === 1 ? "" : "s"} and ${matchedCourses.length} course${matchedCourses.length === 1 ? "" : "s"} matched.</p>
        </div>
        <button type="button" class="btn btn-sm btn-secondary" data-action="clear-search">Clear search</button>
      </div>

      <div class="chip-row">
        ${MAT_TYPES.map((t) => `<button type="button" class="chip ${matFilter === t ? "on" : ""}" data-action="set-mat-filter" data-value="${esc(t)}">${esc(t)}</button>`).join("")}
      </div>

      ${matchedCourses.length ? `
        <div class="section-head" style="margin-top:0.5rem">
          <h2 class="section-title">Matching courses</h2>
        </div>
        <div class="courses-grid" style="margin-bottom:1.25rem">
          ${matchedCourses.map(renderCourseCard).join("")}
        </div>
      ` : ""}

      <div class="section-head" style="margin-top:0.5rem">
        <h2 class="section-title">Materials</h2>
      </div>
      <div class="stack">
        ${matched.length ? matched.map(renderMaterialRow).join("") : emptyState("No matching materials", "Try a course code like MATH 127, a week number, or switch the type filter above.")}
      </div>
    </div>
  `;
}

function renderHomeView() {
  const periodInfo = getCurrentPeriodInfo();
  const todayKey = DAYS[new Date().getDay()];
  const displayDay = TIMETABLE[todayKey]?.length ? todayKey : Object.keys(TIMETABLE).find((d) => TIMETABLE[d].length) || "TUE";
  const todayClasses = periodInfo.isBreak ? [] : TIMETABLE[displayDay] || [];

  const upcomingDeadlines = mats
    .filter((m) => m.deadline && new Date(m.deadline).getTime() > Date.now())
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

  const pastQCount = mats.filter((m) => m.type === "Past Questions").length;
  const studiedCount = mats.filter((m) => studiedIds.has(String(m.id))).length;
  const savedCount = mats.filter((m) => savedIds.has(String(m.id))).length;
  const pinnedAnn = [...anns].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0))[0];

  return `
    <div class="view-enter">
      <section class="home-hero">
        <div>
          <div class="greeting-meta">${esc(periodInfo.label)}${periodInfo.nextLabel ? ` &middot; ${esc(periodInfo.nextLabel)} in ${periodInfo.daysUntilNext}d` : ""}</div>
          <h1>Welcome back, ${esc(me.name)}</h1>
          <p>${periodInfo.isBreak
            ? "Use the quiet window to revise past questions, clear saved notes, and check room changes for Week 9."
            : "Your latest slides, assignment countdowns, and room-accurate class schedule are ready below."}</p>

          <div class="progress-strip">
            <div class="progress-label">
              <span>Semester progress</span>
              <span class="mono">${periodInfo.isBreak
                ? `Break after Week ${periodInfo.week} · ${periodInfo.progressPct}%`
                : `Week ${periodInfo.week} of 10 (${periodInfo.progressPct}%)`}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${periodInfo.progressPct}%"></div>
            </div>
          </div>
        </div>

        <aside class="next-class-panel">
          <div class="next-class-kicker">${periodInfo.isBreak
            ? `No classes today - ${esc(periodInfo.breakLabel)}`
            : `${displayDay === todayKey ? `Today (${displayDay})` : `Next teaching day (${displayDay})`} &middot; Wk ${periodInfo.week} rooms`}</div>
          ${periodInfo.isBreak
            ? `<div class="next-class-item"><span>${esc(periodInfo.resumeMessage)}</span></div>`
            : todayClasses.map((slot) => {
            const code = slot[2];
            const course = COURSE_MAP[code];
            const rm = getRoomForWeek(code, periodInfo.week);
            return `
              <div class="next-class-item">
                <div>
                  <strong class="mono" style="font-size:0.78rem">${esc(code)}</strong>
                  <div style="font-size:0.76rem;color:var(--ink-muted)">${esc(course?.name || slot[1])}</div>
                </div>
                <div style="text-align:right">
                  <div class="next-class-time">${esc(slot[0])}</div>
                  <span class="tt-room ${rm.isAlt ? "is-alt" : ""}">Room ${esc(rm.room)}</span>
                </div>
              </div>
            `;
          }).join("")}
        </aside>
      </section>

      <div class="quick-actions">
        <button type="button" class="action-tile" data-action="go-tab" data-tab="courses">
          <span class="metric-value">${COURSES.length}</span>
          <span class="action-tile-label">Courses</span>
          <span class="action-tile-sub">${studiedCount}/${mats.length} studied</span>
        </button>
        <button type="button" class="action-tile" data-action="go-tab" data-tab="pastq">
          <span class="metric-value">${pastQCount}</span>
          <span class="action-tile-label">Past Questions</span>
          <span class="action-tile-sub">Exam prep archive</span>
        </button>
        <button type="button" class="action-tile" data-action="go-saved">
          <span class="metric-value">${savedCount}</span>
          <span class="action-tile-label">Saved Items</span>
          <span class="action-tile-sub">Bookmarked notes</span>
        </button>
        <button type="button" class="action-tile" data-action="go-tab" data-tab="ai">
          <span class="metric-value">AI</span>
          <span class="action-tile-label">Study Lab</span>
          <span class="action-tile-sub">Tutor, quiz &amp; timer</span>
        </button>
      </div>

      <div class="home-split">
        <section>
          <div class="section-head">
            <h2 class="section-title">Latest uploads</h2>
            <button type="button" class="section-link" data-action="go-tab" data-tab="courses">Browse all courses</button>
          </div>
          <div class="stack">
            ${mats.slice(0, 5).length ? mats.slice(0, 5).map(renderMaterialRow).join("") : emptyState("No uploads yet", "When course reps upload slides or past questions, they'll appear right here.")}
          </div>
        </section>

        <section>
          <div class="section-head">
            <h2 class="section-title">Upcoming deadlines</h2>
          </div>
          <div class="stack">
            ${upcomingDeadlines.length ? upcomingDeadlines.map((m) => `
              <div class="deadline-card">
                <div>
                  <span class="tag tag-code" style="margin-bottom:0.25rem">${esc(m.course)}</span>
                  <strong>${esc(m.title)}</strong>
                  <small>${new Date(m.deadline).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</small>
                </div>
                ${countdownTag(m.deadline)}
              </div>
            `).join("") : emptyState("Clear schedule", "No upcoming assignment deadlines right now.")}
          </div>

          ${pinnedAnn ? `
            <div class="section-head">
              <h2 class="section-title">Latest notice</h2>
              <button type="button" class="section-link" data-action="go-tab" data-tab="ann">All notices</button>
            </div>
            <div class="card ann-card ${pinnedAnn.pinned ? "is-pinned" : ""}">
              ${pinnedAnn.pinned ? `<span class="tag tag-amber">Pinned</span>` : ""}
              <p class="ann-text" style="font-size:0.86rem">${esc(pinnedAnn.text)}</p>
              <div class="mat-meta" style="margin-top:0.6rem">
                <span>${esc(pinnedAnn.by_name)}</span>
                <span>${timeAgo(pinnedAnn.created_at)}</span>
              </div>
            </div>
          ` : ""}
        </section>
      </div>
    </div>
  `;
}

function renderCourseCard(c) {
  const courseMats = mats.filter((m) => m.course === c.code);
  const doneCount = courseMats.filter((m) => studiedIds.has(String(m.id))).length;
  const pct = courseMats.length ? Math.round((doneCount / courseMats.length) * 100) : 0;
  const periodInfo = getCurrentPeriodInfo();
  const rm = getRoomForWeek(c.code, periodInfo.week);

  return `
    <button type="button" class="course-card" data-action="open-course" data-code="${esc(c.code)}">
      <div class="course-top">
        <span class="course-code-wrap">
          <span class="course-dot" style="background:${esc(c.accent)}"></span>
          ${esc(c.code)}
        </span>
        <span class="tag">${esc(c.category)}</span>
      </div>
      <h3 class="course-name">${esc(c.name)}</h3>
      <p class="course-summary">${esc(c.summary)}</p>
      <div class="course-meta">
        <span>${esc(c.lecturer)}</span>
        <span>${periodInfo.isBreak ? esc(periodInfo.breakLabel) : `${esc(c.day)} &middot; Room ${esc(rm.room)}${rm.isAlt ? " (alt week)" : ""}`}</span>
      </div>
      ${courseMats.length ? `
        <div class="progress-track" style="height:5px">
          <div class="progress-fill" style="width:${pct}%;background:${esc(c.accent)}"></div>
        </div>
      ` : ""}
      <div class="course-foot">
        <span>${courseMats.length} material${courseMats.length === 1 ? "" : "s"}${courseMats.length ? ` &middot; ${doneCount} studied` : ""}</span>
        <span>Open &rarr;</span>
      </div>
    </button>
  `;
}

function renderCoursesView() {
  if (selectedCourse && COURSE_MAP[selectedCourse]) {
    const c = COURSE_MAP[selectedCourse];
    const courseMats = mats.filter((m) => m.course === c.code && (matFilter === "All" || m.type === matFilter));
    const grouped = new Map();
    courseMats.forEach((m) => {
      const wk = Number(m.week) || 0;
      if (!grouped.has(wk)) grouped.set(wk, []);
      grouped.get(wk).push(m);
    });
    const sortedWeeks = [...grouped.keys()].sort((a, b) => b - a);
    const periodInfo = getCurrentPeriodInfo();
    const rm = getRoomForWeek(c.code, periodInfo.week);

    return `
      <div class="view-enter">
        <div style="margin-bottom:0.85rem">
          <button type="button" class="btn btn-sm btn-secondary" data-action="close-course">&larr; All courses</button>
        </div>

        <section class="card" style="margin-bottom:1.15rem">
          <div class="page-head" style="margin-bottom:0">
            <div>
              <div class="mat-badges">
                <span class="tag tag-code" style="border-left:3px solid ${esc(c.accent)};padding-left:0.45rem">${esc(c.code)}</span>
                <span class="tag">${esc(c.category)}</span>
                ${periodInfo.isBreak
                  ? `<span class="tag">${esc(periodInfo.breakLabel)}</span>`
                  : `<span class="tt-room ${rm.isAlt ? "is-alt" : ""}">Wk ${periodInfo.week}: Room ${esc(rm.room)}</span>`}
              </div>
              <h1 class="page-title" style="margin-top:0.35rem">${esc(c.name)}</h1>
              <p class="page-desc">${esc(c.lecturer)} &middot; ${esc(c.day)} &middot; ${esc(c.detail)}</p>
            </div>
            <button type="button" class="btn btn-sm" data-action="ask-ai-about" data-course="${esc(c.code)}" data-title="">Ask AI about ${esc(c.code)}</button>
          </div>
        </section>

        <div class="chip-row">
          ${MAT_TYPES.map((t) => `<button type="button" class="chip ${matFilter === t ? "on" : ""}" data-action="set-mat-filter" data-value="${esc(t)}">${esc(t)}</button>`).join("")}
        </div>

        ${sortedWeeks.length ? sortedWeeks.map((wk) => `
          <section class="week-group">
            <h2 class="week-heading">Week ${wk}</h2>
            <div class="stack">
              ${grouped.get(wk).map(renderMaterialRow).join("")}
            </div>
          </section>
        `).join("") : emptyState("No materials in this filter", "Try switching to All above or check back once your course rep uploads notes.")}
      </div>
    `;
  }

  const savedFilter = matFilter === "Saved";
  if (savedFilter) {
    const savedMats = mats.filter((m) => savedIds.has(String(m.id)));
    return `
      <div class="view-enter">
        <div class="page-head">
          <div>
            <h1 class="page-title">Saved materials</h1>
            <p class="page-desc">Bookmarked slides, assignments, and past questions kept on this device.</p>
          </div>
          <button type="button" class="btn btn-sm btn-secondary" data-action="set-mat-filter" data-value="All">Show all courses</button>
        </div>
        <div class="stack">
          ${savedMats.length ? savedMats.map(renderMaterialRow).join("") : emptyState("Nothing bookmarked yet", "Tap the bookmark icon on any slide or past question to save it here for quick revision.")}
        </div>
      </div>
    `;
  }

  return `
    <div class="view-enter">
      <div class="page-head">
        <div>
          <h1 class="page-title">Courses</h1>
          <p class="page-desc">All 7 GCTU BWAD Level 100 Morning courses with room schedules and study progress.</p>
        </div>
        <button type="button" class="btn btn-sm btn-secondary" data-action="go-saved">Saved (${mats.filter((m) => savedIds.has(String(m.id))).length})</button>
      </div>
      <div class="courses-grid">
        ${COURSES.map(renderCourseCard).join("")}
      </div>
    </div>
  `;
}

function renderPastQuestionsView() {
  const list = mats.filter((m) => m.type === "Past Questions" && (pqCourseFilter === "All" || m.course === pqCourseFilter));
  return `
    <div class="view-enter">
      <div class="page-head">
        <div>
          <h1 class="page-title">Past Questions Vault</h1>
          <p class="page-desc">Timed practice makes exams calmer. Filter by course and tick off papers you've solved.</p>
        </div>
      </div>

      <div class="chip-row">
        <button type="button" class="chip ${pqCourseFilter === "All" ? "on" : ""}" data-action="set-pq-filter" data-value="All">All courses</button>
        ${COURSES.map((c) => `<button type="button" class="chip ${pqCourseFilter === c.code ? "on" : ""}" data-action="set-pq-filter" data-value="${esc(c.code)}">${esc(c.code)}</button>`).join("")}
      </div>

      <div class="stack">
        ${list.length ? list.map(renderMaterialRow).join("") : emptyState("No past questions found", "Try another course filter or submit a request in the Requests tab.")}
      </div>
    </div>
  `;
}

function renderTimetableView() {
  const todayKey = DAYS[new Date().getDay()];
  const periodInfo = getCurrentPeriodInfo();
  const currentWk = periodInfo.week;
  const days = ["MON", "TUE", "WED", "THU", "FRI"];

  return `
    <div class="view-enter">
      <div class="page-head">
        <div>
          <h1 class="page-title">Timetable</h1>
          <p class="page-desc">${periodInfo.isBreak
            ? `${esc(periodInfo.breakLabel)} · ${esc(periodInfo.resumeMessage)}`
            : "BWAD Level 100 Morning. Select a week below to see automatic room switches."}</p>
        </div>
        <span class="tag tag-accent mono">${periodInfo.isBreak
          ? esc(periodInfo.breakLabel)
          : `Viewing Week ${ttWeek}${ttWeek === currentWk ? " (Current)" : ""}`}</span>
      </div>

      ${periodInfo.isBreak
        ? `<div class="card" style="margin-top:1rem"><strong>No classes today - ${esc(periodInfo.breakLabel)}</strong><p style="margin:0.5rem 0 0;color:var(--ink-muted)">${esc(periodInfo.resumeMessage)}</p></div>`
        : `
          <div class="week-bar" role="group" aria-label="Select academic week">
            ${Array.from({ length: 10 }, (_, idx) => {
              const wk = idx + 1;
              return `<button type="button" class="chip ${ttWeek === wk ? "on" : ""}" data-action="set-tt-week" data-week="${wk}">Wk ${wk}${wk === currentWk ? "*" : ""}</button>`;
            }).join("")}
          </div>

          <div class="tt-grid">
            ${days.map((d) => {
              const slots = TIMETABLE[d] || [];
              const isToday = d === todayKey;
              return `
                <section class="tt-day ${isToday ? "is-today" : ""}">
                  <div class="tt-day-head">
                    <span class="tt-day-name">${d}</span>
                    ${isToday ? `<span class="tag tag-accent">Today</span>` : `<span class="tag">${slots.length ? `${slots.length} class${slots.length > 1 ? "es" : ""}` : "Free"}</span>`}
                  </div>
                  ${slots.length ? slots.map((slot) => {
                    const code = slot[2];
                    const course = COURSE_MAP[code];
                    const rm = getRoomForWeek(code, ttWeek);
                    return `
                      <article class="tt-slot">
                        <div class="tt-slot-time">${esc(slot[0])}</div>
                        <div class="tt-slot-code">${esc(code)}</div>
                        <div class="tt-slot-name">${esc(course?.name || slot[1])}</div>
                        <span class="tt-room ${rm.isAlt ? "is-alt" : ""}">Room ${esc(rm.room)}${rm.isAlt ? " (alt)" : ""}</span>
                      </article>
                    `;
                  }).join("") : `<div class="tt-free">No scheduled classes.<br>Great day for self-study or revision.</div>`}
                </section>
              `;
            }).join("")}
          </div>

          <div class="card" style="margin-top:1rem;font-size:0.8rem;color:var(--ink-soft)">
            <strong>Room rotation guide:</strong> Amber badges mark alternate-week rooms.
            ${COURSES.filter((c) => c.altRoom).map((c) => `<span style="display:inline-block;margin-left:0.65rem"><strong class="mono">${esc(c.code)}</strong>: ${esc(c.detail)}</span>`).join("")}
          </div>
        `}
    </div>
  `;
}

function renderHistoryItems(list) {
  if (!list.length) {
    return `<p style="font-size:0.8rem;color:var(--ink-muted);margin:0.4rem 0 0">Your recent AI explanations and quizzes will appear here for offline review.</p>`;
  }
  return list.map((item) => `
    <button type="button" class="history-item" data-action="load-ai-history" data-id="${esc(item.id)}">
      <strong>${esc(item.question)}</strong>
      <small>${esc((item.course ? item.course + " · " : "") + item.mode)} &middot; ${timeAgo(item.createdAt)}</small>
    </button>
  `).join("");
}

window.onClassHubAIHistoryUpdate = (updated) => {
  if (Array.isArray(updated) && updated[0]) {
    activeAiAnswer = updated[0].answer || "";
    activeAiQuestion = updated[0].question || activeAiQuestion;
  }
  const el = $("#aiHistoryList");
  if (el) el.innerHTML = renderHistoryItems(updated);
};

function renderAiStudyView() {
  const history = typeof window.ClassHubAIHistory === "function" ? window.ClassHubAIHistory() : [];
  const renderedAnswer = activeAiAnswer && typeof window.ClassHubMarkdown === "function"
    ? window.ClassHubMarkdown(activeAiAnswer)
    : "";

  return `
    <div class="view-enter">
      <div class="page-head">
        <div>
          <h1 class="page-title">AI Study Lab</h1>
          <p class="page-desc">Ask your tutor to unpack tricky concepts, summarize pasted lecture notes, or generate exam-style quizzes.</p>
        </div>
        ${isPreview ? `<span class="tag tag-amber">Offline preview answers</span>` : `<span class="tag tag-accent">Connected to ClassHub AI</span>`}
      </div>

      <div class="ai-layout">
        <section class="card ai-study">
          <input id="studyMode" type="hidden" value="${esc(activeAiMode)}">

          <div class="mode-grid" role="group" aria-label="Study mode">
            <button type="button" class="mode-btn ${activeAiMode === "ask" ? "on" : ""}" data-action="set-ai-mode" data-mode="ask">
              <strong>Explain Topic</strong>
              <span>Step-by-step tutor walkthrough</span>
            </button>
            <button type="button" class="mode-btn ${activeAiMode === "summarize" ? "on" : ""}" data-action="set-ai-mode" data-mode="summarize">
              <strong>Summarize Notes</strong>
              <span>Headings &amp; key takeaways</span>
            </button>
            <button type="button" class="mode-btn ${activeAiMode === "quiz" ? "on" : ""}" data-action="set-ai-mode" data-mode="quiz">
              <strong>Practice Quiz</strong>
              <span>5 questions with answers</span>
            </button>
          </div>

          <div class="starter-row" aria-label="Quick study starters">
            ${AI_STARTERS.map((s, idx) => `<button type="button" class="chip" data-action="use-ai-starter" data-idx="${idx}">${esc(s.label)}</button>`).join("")}
          </div>

          <div class="field">
            <label for="studyCourse" class="field-label">Course context <span class="field-hint">Optional</span></label>
            <select id="studyCourse" class="in">
              <option value="">General computing / mathematics</option>
              ${COURSES.map((c) => `<option value="${esc(c.code + " - " + c.name)}" ${activeAiCourse === (c.code + " - " + c.name) ? "selected" : ""}>${esc(c.code)} &mdash; ${esc(c.name)}</option>`).join("")}
            </select>
          </div>

          <div class="field">
            <label for="studyQuestion" class="field-label">
              <span>${activeAiMode === "summarize" ? "Focus prompt (optional if notes pasted)" : "Your question or topic"}</span>
              <span id="questionCount" class="field-hint mono">${activeAiQuestion.length} / 4,000</span>
            </label>
            <textarea id="studyQuestion" rows="3" maxlength="4000" class="in" placeholder="e.g. Explain how recursion works in CICS 111 using a factorial trace...">${esc(activeAiQuestion)}</textarea>
          </div>

          <div class="field">
            <label for="studyNotes" class="field-label">
              <span>Lecture notes</span>
              <span id="notesCount" class="field-hint mono">${activeAiNotes.length} / 12,000</span>
            </label>
            <textarea id="studyNotes" rows="4" maxlength="12000" class="in" placeholder="Optional: paste lecture text or key bullet points you want summarized or turned into a quiz...">${esc(activeAiNotes)}</textarea>
          </div>

          <button id="askAI" type="button" class="btn" style="width:100%">Ask AI Assistant</button>
          <p id="aiStatus" class="ai-status" role="status"></p>

          <div id="aiAnswerWrap" class="ai-answer-wrap ${renderedAnswer ? "" : "hidden"}">
            <div class="ai-answer-bar">
              <span class="tag tag-accent">Tutor Response</span>
              <button id="copyAiAnswer" type="button" class="btn btn-sm btn-secondary">Copy answer</button>
            </div>
            <div id="aiAnswer" class="ai-answer">${renderedAnswer}</div>
          </div>
        </section>

        <aside class="stack">
          <section class="card timer-card">
            <span class="tag ${timerMode === "focus" ? "tag-accent" : "tag-success"}">${timerMode === "focus" ? "Focus Sprint · 25m" : "Short Break · 5m"}</span>
            <div id="timerDisplay" class="timer-display">${formatTimer(timerRemaining)}</div>
            <div style="font-size:0.78rem;color:var(--ink-muted)">Completed sprints: <strong id="focusCount" class="mono">${focusSessions}</strong></div>
            <div class="timer-controls">
              <button id="timerToggle" type="button" class="btn btn-sm" data-action="timer-toggle">${timerInterval ? "Pause" : "Start"}</button>
              <button type="button" class="btn btn-sm btn-secondary" data-action="timer-reset">Reset</button>
              <button type="button" class="btn btn-sm btn-ghost" data-action="timer-switch">${timerMode === "focus" ? "Break" : "Focus"}</button>
            </div>
          </section>

          <section class="card">
            <h2 class="section-title" style="font-size:0.92rem">Recent study notes</h2>
            <div id="aiHistoryList" class="history-list">
              ${renderHistoryItems(history)}
            </div>
          </section>
        </aside>
      </div>
    </div>
  `;
}

function renderAnnouncementsView() {
  const sorted = [...anns].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  return `
    <div class="view-enter">
      <div class="page-head">
        <div>
          <h1 class="page-title">Announcements</h1>
          <p class="page-desc">Official notices, class shifts, and pinned academic updates.</p>
        </div>
      </div>

      ${isRep() ? `
        <section class="card" style="margin-bottom:1.1rem">
          <div class="field">
            <label for="annText" class="field-label">Post a new announcement</label>
            <textarea id="annText" rows="3" class="in" placeholder="Share venue changes, assignment reminders, or exam updates..."></textarea>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap">
            <label style="font-size:0.82rem;color:var(--ink-soft);display:inline-flex;align-items:center;gap:0.4rem">
              <input type="checkbox" id="annPin"> Pin to top
            </label>
            <button type="button" class="btn btn-sm" data-action="post-ann">Post announcement</button>
          </div>
        </section>
      ` : ""}

      <div class="stack">
        ${sorted.length ? sorted.map((a) => `
          <article class="card ann-card ${a.pinned ? "is-pinned" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem">
              <div>
                ${a.pinned ? `<span class="tag tag-amber">Pinned notice</span>` : `<span class="tag">Update</span>`}
              </div>
              <span style="font-size:0.75rem;color:var(--ink-muted)">${timeAgo(a.created_at)}</span>
            </div>
            <p class="ann-text">${esc(a.text)}</p>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:0.85rem;padding-top:0.65rem;border-top:1px solid var(--line);font-size:0.76rem;color:var(--ink-muted)">
              <span>Posted by ${esc(a.by_name)} &middot; ${when(a.created_at)}</span>
              <div style="display:flex;gap:0.35rem">
                <a href="${esc(wa(`ClassHub Notice: ${a.text}\n${location.origin}`))}" target="_blank" rel="noopener" class="btn btn-sm btn-ghost" style="color:var(--whatsapp)">Share</a>
                ${isRep() ? `<button type="button" class="btn btn-sm btn-ghost" style="color:var(--danger)" data-action="delete-item" data-table="announcements" data-id="${esc(String(a.id))}">Delete</button>` : ""}
              </div>
            </div>
          </article>
        `).join("") : emptyState("No announcements yet", "Course reps can post pinned notices and class updates here.")}
      </div>
    </div>
  `;
}

function renderRequestsView() {
  return `
    <div class="view-enter">
      <div class="page-head">
        <div>
          <h1 class="page-title">Requests</h1>
          <p class="page-desc">Missing lecture slides, marking guides, or past papers? Let your course reps know.</p>
        </div>
      </div>

      <section class="card" style="margin-bottom:1.1rem">
        <div class="field" style="margin-bottom:0.65rem">
          <label for="reqText" class="field-label">Submit a resource request</label>
          <input id="reqText" maxlength="300" class="in" placeholder="e.g. Could we get Week 6 MATH 123 worked examples?">
        </div>
        <button type="button" class="btn btn-sm" data-action="post-req">${isPreview ? "Preview request" : "Send request"}</button>
      </section>

      <div class="stack">
        ${reqs.length ? reqs.map((r) => `
          <article class="card">
            <p class="ann-text" style="margin-top:0">${esc(r.text)}</p>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:0.75rem;font-size:0.76rem;color:var(--ink-muted)">
              <span>${esc(r.by_name)} &middot; ${timeAgo(r.created_at)}</span>
              ${isRep() ? `<button type="button" class="btn btn-sm btn-ghost" style="color:var(--danger)" data-action="delete-item" data-table="requests" data-id="${esc(String(r.id))}">Delete</button>` : ""}
            </div>
          </article>
        `).join("") : emptyState("No open requests", "Everyone seems to have the materials they need right now.")}
      </div>
    </div>
  `;
}

function renderUploadView() {
  return `
    <div class="view-enter">
      <div class="page-head">
        <div>
          <h1 class="page-title">Upload Centre</h1>
          <p class="page-desc">Authorised course rep tool for publishing slides, assignments, notes, and past questions.</p>
        </div>
      </div>

      <section class="card" style="max-width:680px">
        <div class="field">
          <label for="cCode" class="field-label">Course</label>
          <select id="cCode" class="in">
            ${COURSES.map((c) => `<option value="${esc(c.code)}">${esc(c.code)} &mdash; ${esc(c.name)}</option>`).join("")}
          </select>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label for="cWeek" class="field-label">Week</label>
            <select id="cWeek" class="in">
              ${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">Week ${i + 1}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="cType" class="field-label">Type</label>
            <select id="cType" class="in">
              <option>Slides</option>
              <option>Assignment</option>
              <option>Past Questions</option>
              <option>Notes</option>
            </select>
          </div>
        </div>

        <div class="field">
          <label for="cTitle" class="field-label">Title</label>
          <input id="cTitle" class="in" placeholder="e.g. Functions & Modular Design">
        </div>

        <div class="field">
          <label for="cDl" class="field-label">Deadline <span class="field-hint">Optional</span></label>
          <input id="cDl" type="datetime-local" class="in">
        </div>

        <div class="field">
          <label for="cFile" class="field-label">Upload file <span class="field-hint">PDF / slides, max 25 MB</span></label>
          <input id="cFile" type="file" class="in">
        </div>

        <div class="field">
          <label for="cLink" class="field-label">Or paste Google Drive link</label>
          <input id="cLink" class="in" placeholder="https://drive.google.com/...">
        </div>

        <button id="pb" type="button" class="btn" style="width:100%" data-action="post-mat">Publish material</button>

        ${lastMsg ? `
          <div class="share-preview">${esc(lastMsg)}</div>
          <a href="${esc(wa(lastMsg))}" target="_blank" rel="noopener" class="btn btn-sm btn-wa" style="margin-top:0.6rem">Share update to WhatsApp</a>
        ` : ""}
      </section>
    </div>
  `;
}

function renderNav() {
  const tabs = getTabs();
  $("#nav").innerHTML = tabs.map(([key, label, badge]) => `
    <button type="button" class="tab ${tab === key ? "on" : ""}" data-action="go-tab" data-tab="${esc(key)}" ${tab === key ? 'aria-current="page"' : ""}>
      ${esc(label)}${badge ? `<span class="tab-badge">${badge}</span>` : ""}
    </button>
  `).join("");
}

function render() {
  if (!me) return;
  const active = document.activeElement;
  if (active && active.closest("#content") && ["INPUT", "SELECT", "TEXTAREA"].includes(active.tagName)) {
    renderNav();
    return;
  }

  // Mark announcements read when viewing Announcements tab
  if (tab === "ann" && anns.length) {
    anns.forEach((a) => seenAnnIds.add(String(a.id)));
    writeJsonSet(STORAGE.seenAnns, seenAnnIds);
  }

  renderNav();

  $("#searchClear").classList.toggle("hidden", !query);
  $("#searchKbd").classList.toggle("hidden", Boolean(query));

  let html = "";
  if (query) {
    html = renderSearchView();
  } else if (tab === "home") {
    html = renderHomeView();
  } else if (tab === "courses") {
    html = renderCoursesView();
  } else if (tab === "pastq") {
    html = renderPastQuestionsView();
  } else if (tab === "tt") {
    html = renderTimetableView();
  } else if (tab === "ai") {
    html = renderAiStudyView();
  } else if (tab === "ann") {
    html = renderAnnouncementsView();
  } else if (tab === "req") {
    html = renderRequestsView();
  } else if (tab === "upload" && isRep()) {
    html = renderUploadView();
  }

  $("#content").innerHTML = html;
}

function switchTab(nextTab) {
  tab = nextTab;
  query = "";
  $("#search").value = "";
  if (nextTab !== "courses") selectedCourse = null;
  if (nextTab === "courses" && matFilter === "Saved") matFilter = "All";
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ==========================================================================
// Timer Functions
// ==========================================================================

function syncTimerUI() {
  const disp = $("#timerDisplay");
  const toggle = $("#timerToggle");
  const count = $("#focusCount");
  if (disp) disp.textContent = formatTimer(timerRemaining);
  if (toggle) toggle.textContent = timerInterval ? "Pause" : "Start";
  if (count) count.textContent = String(focusSessions);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function toggleTimer() {
  if (timerInterval) {
    stopTimer();
    syncTimerUI();
    return;
  }
  timerInterval = setInterval(() => {
    timerRemaining = Math.max(0, timerRemaining - 1);
    if (timerRemaining === 0) {
      stopTimer();
      playChime();
      if (timerMode === "focus") {
        focusSessions += 1;
        try { localStorage.setItem(STORAGE.pomodoroSessions, String(focusSessions)); } catch { /* ignore */ }
        timerMode = "break";
        timerRemaining = 5 * 60;
        showToast("Focus sprint complete! Take a 5-minute break.", "success");
      } else {
        timerMode = "focus";
        timerRemaining = 25 * 60;
        showToast("Break finished — ready for another focus sprint?", "success");
      }
      if (tab === "ai") render();
      return;
    }
    syncTimerUI();
  }, 1000);
  syncTimerUI();
}

// ==========================================================================
// Supabase Mutations
// ==========================================================================

async function postAnnouncement() {
  const textEl = $("#annText");
  const text = textEl?.value.trim();
  if (!text) return showToast("Write an announcement before posting.", "error");
  const { error } = await sb.from("announcements").insert({ text, pinned: Boolean($("#annPin")?.checked) });
  if (error) return showAlert(error.message);
  textEl.value = "";
  showToast("Announcement posted.", "success");
  await load();
}

async function postRequest() {
  const reqEl = $("#reqText");
  const text = reqEl?.value.trim();
  if (!text) return showToast("Write what material you need first.", "error");

  if (isPreview) {
    reqs.unshift({
      id: "req-prev-" + Date.now(),
      text,
      by_name: "Guest Learner (Preview)",
      created_at: new Date().toISOString()
    });
    reqEl.value = "";
    render();
    showToast("Added locally in Preview Mode.", "success");
    return;
  }

  const { error } = await sb.from("requests").insert({ text });
  if (error) return showAlert(error.message);
  reqEl.value = "";
  showToast("Request sent to course reps.", "success");
  await load();
}

async function postMaterial() {
  const b = $("#pb");
  const course = $("#cCode").value;
  const week = Number($("#cWeek").value);
  const type = $("#cType").value;
  const title = $("#cTitle").value.trim() || `Week ${week} ${type}`;
  const dl = $("#cDl").value;
  const file = $("#cFile").files[0];
  let url = $("#cLink").value.trim();

  b.disabled = true;
  b.textContent = "Publishing...";
  try {
    if (file) {
      if (file.size > 25e6) throw new Error("File is over the 25 MB limit.");
      const path = `${Date.now()}_${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await sb.storage.from("materials").upload(path, file, { contentType: file.type });
      if (error) throw error;
      url = sb.storage.from("materials").getPublicUrl(path).data.publicUrl;
    }
    if (url && !safeUrl(url)) throw new Error("Links must start with https:// or http://");
    const { error } = await sb.from("materials").insert({
      course,
      week,
      type,
      title,
      url: url || null,
      deadline: dl ? new Date(dl).toISOString() : null
    });
    if (error) throw error;
    lastMsg = `New on ClassHub: ${course} Week ${week} - ${type}: ${title}${dl ? `\nDeadline: ${new Date(dl).toLocaleString()}` : ""}\n${location.origin}`;
    showToast("Material published!", "success");
  } catch (e) {
    showAlert("Upload failed: " + e.message);
  } finally {
    b.disabled = false;
    b.textContent = "Publish material";
    await load();
  }
}

function captureAiInputs() {
  const qEl = $("#studyQuestion");
  const nEl = $("#studyNotes");
  const cEl = $("#studyCourse");
  if (qEl) activeAiQuestion = qEl.value;
  if (nEl) activeAiNotes = nEl.value;
  if (cEl) activeAiCourse = cEl.value;
}

// ==========================================================================
// Delegated Events & Keyboard Shortcuts
// ==========================================================================

document.addEventListener("click", (e) => {
  const target = e.target instanceof Element ? e.target.closest("[data-action]") : null;
  if (!target) return;

  const action = target.dataset.action;

  if (action === "go-tab") {
    switchTab(target.dataset.tab);
  } else if (action === "go-saved") {
    tab = "courses";
    selectedCourse = null;
    matFilter = "Saved";
    query = "";
    $("#search").value = "";
    render();
  } else if (action === "clear-search") {
    query = "";
    $("#search").value = "";
    render();
  } else if (action === "open-course") {
    selectedCourse = target.dataset.code;
    matFilter = "All";
    query = "";
    $("#search").value = "";
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else if (action === "close-course") {
    selectedCourse = null;
    render();
  } else if (action === "set-mat-filter") {
    matFilter = target.dataset.value;
    render();
  } else if (action === "set-pq-filter") {
    pqCourseFilter = target.dataset.value;
    render();
  } else if (action === "set-tt-week") {
    ttWeek = Number(target.dataset.week) || 1;
    render();
  } else if (action === "open-reader") {
    const mat = mats.find((x) => String(x.id) === target.dataset.id);
    if (mat) openReaderForMaterial(mat);
  } else if (action === "download-material") {
    const url = safeUrl(target.dataset.url);
    if (url) downloadMaterial(url, target.dataset.filename || "classhub-material", target);
  } else if (action === "reader-pdf-prev" || action === "reader-pdf-next") {
    if (!readerPdfDocument) return;
    readerPdfPage = Math.max(1, Math.min(
      readerPdfDocument.numPages,
      readerPdfPage + (action === "reader-pdf-next" ? 1 : -1)
    ));
    renderReaderPdfPage();
  } else if (action === "reader-zoom-in" || action === "reader-zoom-out") {
    if (!readerPdfDocument) return;
    readerPdfScale = Math.max(0.5, Math.min(2.5, readerPdfScale + (action === "reader-zoom-in" ? 0.2 : -0.2)));
    renderReaderPdfPage();
  } else if (action === "toggle-save") {
    const id = target.dataset.id;
    if (savedIds.has(id)) {
      savedIds.delete(id);
      showToast("Removed from saved items.");
    } else {
      savedIds.add(id);
      showToast("Saved for later revision.", "success");
    }
    writeJsonSet(STORAGE.saved, savedIds);
    if (target.dataset.inReader) {
      target.textContent = savedIds.has(id) ? "Saved" : "Save for later";
    } else {
      render();
    }
  } else if (action === "toggle-studied") {
    const id = target.dataset.id;
    if (studiedIds.has(id)) {
      studiedIds.delete(id);
      showToast("Unmarked as studied.");
    } else {
      studiedIds.add(id);
      showToast("Marked as studied — nice progress!", "success");
    }
    writeJsonSet(STORAGE.studied, studiedIds);
    if (target.dataset.inReader) {
      target.textContent = studiedIds.has(id) ? "Marked studied" : "Mark as studied";
      target.classList.toggle("btn-secondary", studiedIds.has(id));
    } else {
      render();
    }
  } else if (action === "delete-item") {
    const table = target.dataset.table;
    const id = target.dataset.id;
    showConfirm("Delete this item?", "Are you sure you want to permanently remove this?", async () => {
      const { error } = await sb.from(table).delete().eq("id", id);
      if (error) return showAlert(error.message);
      showToast("Item deleted.");
      await load();
    }, "Delete");
  } else if (action === "post-ann") {
    postAnnouncement();
  } else if (action === "post-req") {
    postRequest();
  } else if (action === "post-mat") {
    postMaterial();
  } else if (action === "set-ai-mode") {
    captureAiInputs();
    activeAiMode = target.dataset.mode;
    render();
  } else if (action === "use-ai-starter") {
    const s = AI_STARTERS[Number(target.dataset.idx)];
    if (!s) return;
    const course = COURSE_MAP[s.course];
    activeAiMode = s.mode;
    activeAiCourse = course ? `${course.code} - ${course.name}` : "";
    activeAiQuestion = s.prompt;
    activeAiNotes = "";
    render();
    $("#studyQuestion")?.focus();
  } else if (action === "ask-ai-about") {
    closeReader();
    const code = target.dataset.course || "";
    const title = target.dataset.title || "";
    const course = COURSE_MAP[code];
    activeAiMode = "ask";
    activeAiCourse = course ? `${course.code} - ${course.name}` : "";
    activeAiQuestion = title
      ? `Help me understand "${title}" from ${code} with simple examples and key exam tips.`
      : `Give me a clear study roadmap for the key topics in ${code} (${course?.name || ""}).`;
    switchTab("ai");
  } else if (action === "load-ai-history") {
    const list = typeof window.ClassHubAIHistory === "function" ? window.ClassHubAIHistory() : [];
    const item = list.find((x) => x.id === target.dataset.id);
    if (!item) return;
    activeAiMode = item.mode || "ask";
    activeAiCourse = item.course || "";
    activeAiQuestion = item.question || "";
    activeAiAnswer = item.answer || "";
    window.__lastAiAnswerRaw = activeAiAnswer;
    render();
  } else if (action === "timer-toggle") {
    toggleTimer();
  } else if (action === "timer-reset") {
    stopTimer();
    timerRemaining = timerMode === "focus" ? 25 * 60 : 5 * 60;
    syncTimerUI();
  } else if (action === "timer-switch") {
    stopTimer();
    timerMode = timerMode === "focus" ? "break" : "focus";
    timerRemaining = timerMode === "focus" ? 25 * 60 : 5 * 60;
    render();
  }
});

// Modal button listeners
$("#readerCloseBtn")?.addEventListener("click", closeReader);
$("#confirmCancel")?.addEventListener("click", closeConfirm);
$("#confirmOk")?.addEventListener("click", () => {
  const fn = _confirmAction;
  closeConfirm();
  if (fn) fn();
});
$("#alertOk")?.addEventListener("click", closeAlert);
$("#appConfirm")?.addEventListener("click", (e) => { if (e.target === $("#appConfirm")) closeConfirm(); });
$("#appAlert")?.addEventListener("click", (e) => { if (e.target === $("#appAlert")) closeAlert(); });

// Search input
$("#search")?.addEventListener("input", (e) => {
  query = e.target.value.trim();
  render();
});

$("#searchClear")?.addEventListener("click", () => {
  query = "";
  $("#search").value = "";
  render();
  $("#search").focus();
});

// Keyboard shortcuts: Ctrl/Cmd+K or "/" focuses search, Esc closes modals / clears search
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!$("#readerModal").classList.contains("hidden")) {
      closeReader();
    } else if (!$("#appConfirm").classList.contains("hidden")) {
      closeConfirm();
    } else if (!$("#appAlert").classList.contains("hidden")) {
      closeAlert();
    } else if (!$("#installModal").classList.contains("hidden")) {
      $("#installModal").classList.add("hidden");
    } else if (query && document.activeElement === $("#search")) {
      query = "";
      $("#search").value = "";
      $("#search").blur();
      render();
    }
    return;
  }

  if (!me) return;

  const isTyping = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    $("#search")?.focus();
  } else if (e.key === "/" && !isTyping) {
    e.preventDefault();
    $("#search")?.focus();
  }
});