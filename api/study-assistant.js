import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const tasks = {
  ask: "Explain the topic clearly as a patient tutor.",

  summarize:
    "Summarize the supplied lecture notes using headings and key points.",

  quiz:
    "Create five revision questions with suggested answers.",
};

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  // Only accept POST requests.
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");

    return res.status(405).json({
      error: "Method not allowed.",
    });
  }

  try {
    // Check that the OpenAI API key is configured.
    if (!process.env.OPENAI_API_KEY) {
      console.error("OPENAI_API_KEY is not configured.");

      return res.status(500).json({
        error: "Study Assistant is not configured correctly.",
      });
    }

    // Require an authenticated Supabase user.
    const authorization = req.headers.authorization || "";

    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!token) {
      return res.status(401).json({
        error: "Please sign in to use ClassHub AI.",
      });
    }

    // Supabase configuration.
    const supabaseUrl =
      "https://tfndjpwviuyqpudwtmjf.supabase.co";

    const supabaseAnonKey =
      process.env.SUPABASE_ANON_KEY ||
      "YOUR_SUPABASE_ANON_KEY";

    // Validate Supabase configuration.
    if (
      !supabaseUrl ||
      !supabaseAnonKey ||
      supabaseAnonKey === "YOUR_SUPABASE_ANON_KEY"
    ) {
      console.error("Supabase configuration is missing.");

      return res.status(500).json({
        error: "Authentication service is not configured.",
      });
    }

    // Verify the user's Supabase session.
    const authResponse = await fetch(
      `${supabaseUrl}/auth/v1/user`,
      {
        method: "GET",
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!authResponse.ok) {
      return res.status(401).json({
        error: "Your session is invalid. Please sign in again.",
      });
    }

    // Read the request body.
    const {
      question,
      notes = "",
      mode = "ask",
    } = req.body || {};

    // Validate the question.
    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 4000
    ) {
      return res.status(400).json({
        error: "Enter a question of up to 4,000 characters.",
      });
    }

    // Validate the lecture notes.
    if (
      typeof notes !== "string" ||
      notes.length > 12000
    ) {
      return res.status(400).json({
        error: "Notes must not exceed 12,000 characters.",
      });
    }

    // Validate the selected study mode.
    if (
      typeof mode !== "string" ||
      !Object.hasOwn(tasks, mode)
    ) {
      return res.status(400).json({
        error: "Choose a valid study task.",
      });
    }

    // Choose a model available to your OpenAI API project.
    const model =
      process.env.OPENAI_MODEL || "gpt-4.1-mini";

    // Generate the study assistant response.
    const response = await openai.responses.create({
      model,

      instructions: `
You are ClassHub AI, a helpful academic tutor for
students at the Ghana Communication Technology University (GCTU).

Your responsibilities:

1. Explain difficult topics in simple, clear language.
2. Help students understand programming, mathematics,
   computer science, and other academic subjects.
3. Use examples when they make an explanation easier.
4. Break complicated concepts into manageable steps.
5. When summarizing lecture notes, use headings,
   bullet points, and key concepts.
6. When creating quizzes, provide five useful revision
   questions and suggested answers.
7. When answering questions about supplied lecture notes,
   distinguish information in the notes from general knowledge.
8. Never invent official GCTU course information or
   pretend to know information you cannot verify.
9. Encourage students to understand the material rather
   than simply memorize answers.

Selected task:
${tasks[mode]}
      `,

      input:
        `Student's question or topic:\n${question.trim()}\n\n` +
        `Lecture notes:\n${notes}`,

      max_output_tokens: 1200,
    });

    // Return the answer.
    return res.status(200).json({
      answer: response.output_text,
    });

  } catch (error) {
    // Log diagnostic details without logging API keys.
    console.error("ClassHub AI error:", {
      message: error.message,
      status: error.status,
      code: error.code,
    });

    return res.status(500).json({
      error:
        "ClassHub AI could not respond. Please try again.",
    });
  }
}