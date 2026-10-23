
(function () {
  "use strict";

  document.addEventListener("click", async function (event) {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    const button = target.closest("#askAI");

    if (!button || button.disabled) {
      return;
    }

    const questionInput = document.getElementById("studyQuestion");
    const notesInput = document.getElementById("studyNotes");
    const modeInput = document.getElementById("studyMode");
    const answerBox = document.getElementById("aiAnswer");
    const statusBox = document.getElementById("aiStatus");

    if (
      !questionInput ||
      !notesInput ||
      !modeInput ||
      !answerBox ||
      !statusBox
    ) {
      console.error("AI Study Assistant: Required HTML elements are missing.");
      return;
    }

    const question = questionInput.value.trim();
    const notes = notesInput.value.trim();
    const mode = modeInput.value;

    if (!question && !notes) {
      statusBox.textContent =
        "Please enter a question or paste your study notes.";
      return;
    }

    if (question.length > 4000 || notes.length > 12000) {
      statusBox.textContent =
        "Your question or notes exceed the allowed length.";
      return;
    }

    const client = window.classHubSupabase;

    if (!client || !client.auth) {
      statusBox.textContent =
        "Supabase is not ready. Refresh ClassHub and try again.";
      console.error("AI Study Assistant: Supabase client not found.");
      return;
    }

    button.disabled = true;
    button.textContent = "Thinking...";
    statusBox.textContent = "Preparing your answer...";
    answerBox.textContent = "";

    try {
      const sessionResult = await client.auth.getSession();

      if (sessionResult.error) {
        throw sessionResult.error;
      }

      const session = sessionResult.data.session;

      if (!session || !session.access_token) {
        throw new Error("Please sign in again to use the AI assistant.");
      }

      statusBox.textContent = "Asking the AI assistant...";

      const response = await fetch("/api/study-assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + session.access_token
        },
        body: JSON.stringify({
          question: question,
          notes: notes,
          mode: mode
        })
      });

      let result;

      try {
        result = await response.json();
      } catch {
        throw new Error(
          "The server returned an invalid response. Please try again."
        );
      }

      if (!response.ok) {
        throw new Error(
          result.error ||
          "The AI request failed. Please try again."
        );
      }

      if (!result.answer) {
        throw new Error("The AI assistant returned an empty answer.");
      }

      answerBox.textContent = result.answer;
      statusBox.textContent = "Answer ready.";

    } catch (error) {
      console.error("AI Study Assistant error:", error);

      statusBox.textContent =
        error.message || "Something went wrong. Please try again.";

    } finally {
      button.disabled = false;
      button.textContent = "Ask AI Assistant";
    }
  });
})();
