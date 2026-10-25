
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: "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". 
process.env.OPENAI_API_KEY,
});

const tasks = {
  ask: "Explain the topic clearly as a patient tutor.",
  summarize:
    "Summarize the supplied lecture notes using headings and key points.",
  quiz:
    "Create five revision questions with suggested answers."
};

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      error: "Method not allowed."
    });
  }

  try {
    // Require an authenticated Supabase user.
    const authorization = req.headers.authorization || "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!token) {
      return res.status(401).json({
        error: "Please sign in to use ClassHub AI."
      });
    }

    const supabaseUrl = "https://tfndjpwviuyqpudwtmjf.supabase.co";
    const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmbmRqcHd2aXV5cXB1ZHd0bWpmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI2NTM4OTYsImV4cCI6MjEwODIyOTg5Nn0.9oK9R3uxEOmh1fGCbGQH3uEbmzw4fKIFmV9gnmHLPeo";

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error("Supabase server configuration is missing.");
    }

    const authResponse = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`,
      {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!authResponse.ok) {
      return res.status(401).json({
        error: "Your session is invalid. Please sign in again."
      });
    }

    const { question, notes = "", mode = "ask" } = req.body || {};

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 4000
    ) {
      return res.status(400).json({
        error: "Enter a question of up to 4,000 characters."
      });
    }

    if (
      typeof notes !== "string" ||
      notes.length > 12000
    ) {
      return res.status(400).json({
        error: "Notes must not exceed 12,000 characters."
      });
    }

    if (!Object.hasOwn(tasks, mode)) {
      return res.status(400).json({
        error: "Choose a valid study task."
      });
    }

    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6-astra",
      instructions: `
        You are ClassHub AI, a helpful academic tutor for GCTU students.
        Explain ideas in simple language.
        Help students learn programming, mathematics and other subjects.
        When summarizing, use only the supplied notes for claims about
        those notes. Do not invent official course information.
        Acknowledge uncertainty and encourage students to verify
        important information with their lecturers.

        Task: ${tasks[mode]}
      `,
      input:
        `Student's question or topic:\n${question}\n\n` +
        `Lecture notes:\n${notes}`,
      max_output_tokens: 1200
    });

    return res.status(200).json({
      answer: response.output_text
    });

  } catch (error) {
    console.error("ClassHub AI error:", error.message);

    return res.status(500).json({
      error: "ClassHub AI could not respond. Please try again."
    });
  }
}
