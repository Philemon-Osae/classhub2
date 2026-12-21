// Read-only sample data for visitors exploring ClassHub before signing in.
// Uses the real GCTU BWAD Level 100 course list from config.js.

function futureIso(daysAhead, hour = 17, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function pastIso(hoursAgo) {
  return new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
}

export const PREVIEW_USER = {
  id: "preview-student",
  name: "Guest Learner",
  role: "student",
  index_number: "0000000000",
  isPreview: true
};

export const PREVIEW_MATERIALS = [
  {
    id: "prev-1",
    course: "CICS 111",
    week: 8,
    type: "Slides",
    title: "Functions, Scope & Modular Design",
    by_name: "Course Rep (Sample)",
    created_at: pastIso(6),
    deadline: null,
    url: "",
    previewSummary: "Covers parameter passing (by value vs reference), local vs global scope, return values, and breaking large programs into testable helper functions.\n\nKey Takeaways:\n- Keep functions focused on one task.\n- Avoid hidden mutations of global variables.\n- Trace call stacks carefully before coding loops inside functions."
  },
  {
    id: "prev-2",
    course: "MATH 127",
    week: 8,
    type: "Assignment",
    title: "Problem Set 4: Graph Theory & Relations",
    by_name: "Course Rep (Sample)",
    created_at: pastIso(18),
    deadline: futureIso(4, 23, 59),
    url: "",
    previewSummary: "Covers equivalence relations (reflexive, symmetric, transitive), adjacency matrices, vertex degrees, and Euler vs Hamilton paths.\n\nSubmission tip: Show all intermediate relation pairs and verify the Handshaking Lemma (sum of degrees = 2|E|)."
  },
  {
    id: "prev-3",
    course: "CIIS 115",
    week: 7,
    type: "Notes",
    title: "Fetch-Decode-Execute Cycle & Cache Hierarchy",
    by_name: "Course Rep (Sample)",
    created_at: pastIso(32),
    deadline: null,
    url: "",
    previewSummary: "Registers covered: PC (Program Counter), MAR, MDR, CIR, and Accumulator.\n\nMemory speed hierarchy (fastest to slowest):\n1. CPU Registers\n2. L1 / L2 / L3 Cache\n3. Main Memory (RAM)\n4. SSD / HDD Secondary Storage"
  },
  {
    id: "prev-4",
    course: "MATH 123",
    week: 7,
    type: "Past Questions",
    title: "2025 Mid-Semester Examination & Marking Guide",
    by_name: "Course Rep (Sample)",
    created_at: pastIso(54),
    deadline: null,
    url: "",
    previewSummary: "Includes 4 structured questions on binary/hexadecimal arithmetic, 3x3 matrix determinants, Gaussian elimination, and rounding/truncation error analysis.\n\nPractice advice: Time yourself to 90 minutes without notes first, then compare steps."
  },
  {
    id: "prev-5",
    course: "CIMP 235",
    week: 8,
    type: "Assignment",
    title: "Mobile UX Audit: Offline-First Case Study",
    by_name: "Course Rep (Sample)",
    created_at: pastIso(72),
    deadline: futureIso(9, 17, 0),
    url: "",
    previewSummary: "Compare two mobile apps used in Ghana under intermittent 3G/4G connectivity. Evaluate caching, touch-target sizing (min 44px), battery usage, and state recovery."
  },
  {
    id: "prev-6",
    course: "CIIS 151",
    week: 6,
    type: "Slides",
    title: "Spreadsheet Formulas, VLOOKUP & Pivot Tables",
    by_name: "Course Rep (Sample)",
    created_at: pastIso(110),
    deadline: null,
    url: "",
    previewSummary: "Hands-on walkthrough covering absolute ($A$1) vs relative references, IF/IFS nesting, XLOOKUP/VLOOKUP matching, conditional formatting, and summarizing student grade tables with pivot tables."
  },
  {
    id: "prev-7",
    course: "CIET 151",
    week: 6,
    type: "Notes",
    title: "Digital Divide & Ethics in Emerging Tech",
    by_name: "Course Rep (Sample)",
    created_at: pastIso(140),
    deadline: null,
    url: "",
    previewSummary: "Examines unequal access to broadband infrastructure, algorithmic bias, privacy frameworks, and how university students can design more inclusive software systems."
  },
  {
    id: "prev-8",
    course: "CICS 111",
    week: 5,
    type: "Past Questions",
    title: "2024 End-of-Semester Past Paper",
    by_name: "Course Rep (Sample)",
    created_at: pastIso(190),
    deadline: null,
    url: "",
    previewSummary: "Section A: 20 MCQs on operators, types, and loop tracing.\nSection B: Write modular functions to compute grade averages, reverse arrays in-place, and validate numeric user input."
  },
  {
    id: "prev-9",
    course: "MATH 127",
    week: 4,
    type: "Past Questions",
    title: "2024 Discrete Math Quiz Bank (Logic & Sets)",
    by_name: "Course Rep (Sample)",
    created_at: pastIso(240),
    deadline: null,
    url: "",
    previewSummary: "Practice set covering tautologies, contradictions, biconditionals, Venn diagram cardinality (Inclusion-Exclusion Principle), and mathematical induction."
  }
];

export const PREVIEW_ANNOUNCEMENTS = [
  {
    id: "ann-prev-1",
    text: "Week 9 resumes on Monday, 4 January 2027 after the Christmas break. Check the Timetable tab with the Week 9 selector active — MATH 123 is in D4B, CICS 111 is in D1, and MATH 127 moves to D4A.",
    pinned: true,
    by_name: "Academic Notice (Sample)",
    created_at: pastIso(4)
  },
  {
    id: "ann-prev-2",
    text: "Remember: you can bookmark slides and tick off materials you've studied. Your progress stays saved on this device even when studying offline.",
    pinned: false,
    by_name: "ClassHub Team",
    created_at: pastIso(28)
  },
  {
    id: "ann-prev-3",
    text: "Peer study circle for MATH 127 Graph Theory and CICS 111 Arrays meets Friday afternoon after CIMP 235.",
    pinned: false,
    by_name: "Course Rep (Sample)",
    created_at: pastIso(76)
  }
];

export const PREVIEW_REQUESTS = [
  {
    id: "req-prev-1",
    text: "Could we get the worked solutions for MATH 123 Gaussian elimination examples from Week 6?",
    by_name: "Student (Sample)",
    created_at: pastIso(15)
  },
  {
    id: "req-prev-2",
    text: "Please upload the 2025 CIIS 115 past paper when available.",
    by_name: "Student (Sample)",
    created_at: pastIso(62)
  }
];

export function buildPreviewAiAnswer(question, notes, mode, course) {
  const topic = question || (notes ? notes.slice(0, 80) + "..." : "your selected course topic");
  const courseLabel = course ? `${course} · ` : "";

  if (mode === "quiz") {
    return `### ${courseLabel}Preview Revision Quiz\n\n*You're viewing an offline preview response. Sign in with your GCTU account to connect to the live ClassHub AI tutor.*\n\n**Topic focus:** ${topic}\n\n1. **Definition check:** Explain the core concept behind this topic in two sentences.\n   - *Suggested answer:* State the formal purpose first, then describe the primary rule or mechanism that makes it work.\n\n2. **Worked application:** Why is breaking a complex problem into smaller steps essential?\n   - *Suggested answer:* Smaller sub-problems are easier to trace, verify mathematically, test in code, and debug independently.\n\n3. **Common pitfall:** Name one mistake students often make in exams on this topic.\n   - *Suggested answer:* Skipping boundary conditions (such as empty sets, zero indices, or base cases) and forgetting to verify assumptions.\n\n4. **Compare & contrast:** How does this concept differ from an adjacent concept in your lecture notes?\n   - *Suggested answer:* Focus on input requirements, efficiency/complexity, and the exact problem scenario where each applies.\n\n5. **Short proof / trace:** Walk through a small concrete example with 3 items.\n   - *Suggested answer:* Label initial values, show each transformation line-by-line, and double-check the final state.`;
  }

  if (mode === "summarize") {
    return `### ${courseLabel}Structured Study Summary (Preview)\n\n*Sign in with your GCTU account to summarize your own notes live with ClassHub AI.*\n\n#### Key Concept\n- Focus area: **${topic}**\n- Aim to connect definitions with a worked example so you can explain the *why*, not just memorize terms.\n\n#### Core Takeaways\n- Identify the **inputs**, **rules/transformations**, and **expected outputs**.\n- Practice one simple case first before attempting multi-step exam problems.\n- Flag unfamiliar symbols or formulas in your notes for quick review before quizzes.\n\n#### Study Next\n- Open the **Past Questions** tab to test yourself under timed conditions.\n- Use the **Focus Timer** above for one 25-minute active recall sprint.`;
  }

  return `### ${courseLabel}Tutor Walkthrough (Preview)\n\n*You're exploring ClassHub in offline Preview Mode. Sign in with your GCTU account to ask the live AI assistant any question.*\n\n**Question:** ${topic}\n\n#### 1. Start with the intuition\nThink of every topic in computing and mathematics as a clear contract: **what goes in**, **what rule transforms it**, and **what comes out**.\n\n#### 2. Break it into small steps\n- Write down the exact definitions or formulas given in class.\n- Test the rule on a tiny example (like \`n = 2\` or \`n = 3\`).\n- Look for invariants — what stays true after every step?\n\n#### 3. Check your understanding\nTry explaining the concept aloud in 30 seconds without looking at your notes. Anywhere you hesitate is the exact spot to review next.\n\n\`\`\`text\nStudy Loop: Read -> Trace small example -> Self-quiz -> Review gaps\n\`\`\``;
}
