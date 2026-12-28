(function () {
  "use strict";

  const HISTORY_KEY = "classhub-ai-history";
  const MAX_HISTORY = 8;

  function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>"']/g, function (ch) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[ch];
    });
  }

  function formatInline(text) {
    let out = escapeHtml(text);
    const codeTokens = [];
    out = out.replace(/`([^`]+)`/g, function (_, code) {
      const idx = codeTokens.length;
      codeTokens.push("<code>" + code + "</code>");
      return "%%INLINE_CODE_" + idx + "%%";
    });
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
    out = out.replace(/%%INLINE_CODE_(\d+)%%/g, function (_, idx) {
      return codeTokens[Number(idx)] || "";
    });
    return out;
  }

  function renderMarkdown(raw) {
    const src = String(raw ?? "").replace(/\r\n/g, "\n").trim();
    if (!src) return "";
    const blocks = [];
    const placeholderSrc = src.replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g, function (_, lang, code) {
      const idx = blocks.length;
      blocks.push("<pre><code" + (lang ? ' class="lang-' + escapeHtml(lang) + '"' : "") + ">" + escapeHtml(code.trimEnd()) + "</code></pre>");
      return "\n%%CODE_BLOCK_" + idx + "%%\n";
    });
    const lines = placeholderSrc.split("\n");
    const html = [];
    let listType = null;
    function closeList() {
      if (listType) {
        html.push("</" + listType + ">");
        listType = null;
      }
    }
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) { closeList(); continue; }
      const codeMatch = /^%%CODE_BLOCK_(\d+)%%$/.exec(line);
      if (codeMatch) { closeList(); html.push(blocks[Number(codeMatch[1])] || ""); continue; }
      const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
      if (headingMatch) {
        closeList();
        const level = headingMatch[1].length <= 3 ? "h3" : "h4";
        html.push("<" + level + ">" + formatInline(headingMatch[2]) + "</" + level + ">");
        continue;
      }
      const ulMatch = /^[-*]\s+(.+)$/.exec(line);
      if (ulMatch) {
        if (listType !== "ul") { closeList(); html.push("<ul>"); listType = "ul"; }
        html.push("<li>" + formatInline(ulMatch[1]) + "</li>");
        continue;
      }
      const olMatch = /^\d+\.\s+(.+)$/.exec(line);
      if (olMatch) {
        if (listType !== "ol") { closeList(); html.push("<ol>"); listType = "ol"; }
        html.push("<li>" + formatInline(olMatch[1]) + "</li>");
        continue;
      }
      closeList();
      html.push("<p>" + formatInline(line) + "</p>");
    }
    closeList();
    return html.join("\n");
  }

  function loadHistory() {
    try {
      const data = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function saveHistory(entry) {
    try {
      const next = [entry, ...loadHistory().filter(function (x) {
        return !(x.question === entry.question && x.mode === entry.mode);
      })].slice(0, MAX_HISTORY);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      return next;
    } catch {
      return [];
    }
  }

  window.ClassHubMarkdown = renderMarkdown;
  window.ClassHubAIHistory = loadHistory;

  // FIX: app.js renders counts as .field-hint inside the label, not #questionCount
  function updateCounters() {
    const q = document.getElementById("studyQuestion");
    const n = document.getElementById("studyNotes");
    if (q) {
      const hint = q.closest(".field")?.querySelector(".field-hint");
      if (hint) hint.textContent = q.value.length + " / 4,000";
    }
    if (n) {
      const hint = n.closest(".field")?.querySelector(".field-hint");
      if (hint) hint.textContent = n.value.length + " / 12,000";
    }
  }

  document.addEventListener("input", function (event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.id === "studyQuestion" || target.id === "studyNotes") {
      updateCounters();
    }
  });

  document.addEventListener("click", async function (event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const copyBtn = target.closest("#copyAiAnswer");
    if (copyBtn) {
      const raw = window.__lastAiAnswerRaw || document.getElementById("aiAnswer")?.textContent || "";
      if (!raw.trim()) return;
      try {
        await navigator.clipboard.writeText(raw);
        if (window.showToast) window.showToast("Answer copied to clipboard.", "success");
      } catch {
        if (window.showToast) window.showToast("Could not copy automatically. Select and copy the text.", "error");
      }
      return;
    }

    const button = target.closest("#askAI");
    if (!button || button.disabled) return;

    const questionInput = document.getElementById("studyQuestion");
    const notesInput = document.getElementById("studyNotes");
    const modeInput = document.getElementById("studyMode");
    const courseInput = document.getElementById("studyCourse");
    const answerBox = document.getElementById("aiAnswer");
    const answerWrap = document.getElementById("aiAnswerWrap");
    const statusBox = document.getElementById("aiStatus");

    if (!questionInput || !notesInput || !modeInput || !answerBox || !statusBox) {
      console.error("AI Study Assistant: Required HTML elements are missing.");
      return;
    }

    const question = questionInput.value.trim();
    const notes = notesInput.value.trim();
    const mode = modeInput.value || "ask";
    const course = courseInput ? courseInput.value : "";

    if (!question && !notes) {
      statusBox.textContent = "Please enter a question or paste your study notes.";
      questionInput.focus();
      return;
    }

    if (mode === "ask" && !question) {
      statusBox.textContent = "Enter a question or topic for Explain mode, or switch to Summarize Notes.";
      questionInput.focus();
      return;
    }

    if (question.length > 4000 || notes.length > 12000) {
      statusBox.textContent = "Your question (max 4,000) or notes (max 12,000) exceed the allowed length.";
      return;
    }

    const effectiveQuestion = question || (
      mode === "summarize"
        ? "Summarize the supplied lecture notes clearly."
        : "Create five revision questions with suggested answers from these notes."
    );

    button.disabled = true;
    button.textContent = "Thinking...";
    statusBox.textContent = "Preparing your answer...";
    answerBox.innerHTML = "";
    if (answerWrap) answerWrap.classList.add("hidden");

    try {
      let answerText = "";

      if (window.classHubPreviewMode && typeof window.classHubPreviewAI === "function") {
        await new Promise(function (r) { setTimeout(r, 420); });
        answerText = window.classHubPreviewAI(effectiveQuestion, notes, mode, course);
        statusBox.textContent = "Preview answer ready. Sign in with GCTU to connect to live ClassHub AI.";
      } else {
        const client = window.classHubSupabase;
        if (!client || !client.auth) {
          throw new Error("Supabase is not ready. Refresh ClassHub and try again.");
        }

        const sessionResult = await client.auth.getSession();
        if (sessionResult.error) throw sessionResult.error;

        const session = sessionResult.data.session;
        if (!session || !session.access_token) {
          throw new Error("Please sign in again to use the AI assistant.");
        }

        statusBox.textContent = "Asking ClassHub AI...";

        const response = await fetch("/api/study-assistant", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + session.access_token
          },
          body: JSON.stringify({
            question: effectiveQuestion,
            notes: notes,
            mode: mode,
            course: course
          })
        });

        let result;
        try {
          result = await response.json();
        } catch {
          // FIX: clearer message when /api doesn't exist (e.g. GitHub Pages static hosting)
          throw new Error("AI server not found (404). Deploy ClassHub on Vercel with /api/study-assistant, or use Preview Mode.");
        }

        if (!response.ok) {
          throw new Error(result.error || "The AI request failed. Please try again.");
        }

        if (!result.answer) {
          throw new Error("The AI assistant returned an empty answer.");
        }

        answerText = result.answer;
        statusBox.textContent = "Answer ready & saved to Recent Notes.";
      }

      window.__lastAiAnswerRaw = answerText;
      answerBox.innerHTML = renderMarkdown(answerText);
      if (answerWrap) answerWrap.classList.remove("hidden");

      const updatedHistory = saveHistory({
        id: "ai-" + Date.now(),
        question: effectiveQuestion,
        mode: mode,
        course: course,
        answer: answerText,
        createdAt: new Date().toISOString()
      });

      if (typeof window.onClassHubAIHistoryUpdate === "function") {
        window.onClassHubAIHistoryUpdate(updatedHistory);
      }
    } catch (error) {
      console.error("AI Study Assistant error:", error);
      statusBox.textContent = error.message || "Something went wrong. Please try again.";
    } finally {
      button.disabled = false;
      button.textContent = "Ask AI Assistant";
    }
  });
})();