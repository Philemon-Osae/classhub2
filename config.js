export const SUPABASE_URL = "https://tfndjpwviuyqpudwtmjf.supabase.co";
export const SUPABASE_KEY = "sb_publishable_VKBTHK552bDlDWctOoGn-Q_4Qk_7-3q";

export const COURSES = [
  {
    code: "MATH 127",
    name: "Discrete Mathematics",
    lecturer: "Dr. Isaac Akoto",
    ROOM: "D2A",
    detail: "D2A (wks 2,4,6,8,10; D4A)",
    day: "FRI 9-11AM",
    dayKey: "FRI",
    time: "9:00 – 11:00 AM",
    primaryWeeks: [2, 4, 6, 8, 10],
    altRoom: "D4A",
    category: "Mathematics",
    accent: "#123a22",
    summary: "Logic, sets, relations, combinatorics, and graph theory foundations for computing."
  },
  {
    code: "CICS 111",
    name: "Principles of Programming",
    lecturer: "Mr. Julius Xenyo",
    ROOM: "D1",
    detail: "D1 (wks 1,5,9; G19)",
    day: "TUE 7-9AM",
    dayKey: "TUE",
    time: "7:00 – 9:00 AM",
    primaryWeeks: [1, 5, 9],
    altRoom: "G19",
    category: "Programming",
    accent: "#123a22",
    summary: "Structured problem solving, control flow, functions, arrays, and debugging habits."
  },
  {
    code: "CIIS 151",
    name: "Microcomputer Applications",
    lecturer: "Ms. Rickma Salley",
    ROOM: "D4",
    detail: "D4 (all weeks)",
    day: "WED 11AM-1PM",
    dayKey: "WED",
    time: "11:00 AM – 1:00 PM",
    primaryWeeks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    altRoom: null,
    category: "Productivity",
    accent: "#123a22",
    summary: "Practical spreadsheets, document automation, presentations, and database basics."
  },
  {
    code: "CIIS 115",
    name: "Introduction to Computer Systems",
    lecturer: "Mr. Philip Angua",
    ROOM: "D1",
    detail: "D1 (wks 4,8; G19)",
    day: "THU 1-3PM",
    dayKey: "THU",
    time: "1:00 – 3:00 PM",
    primaryWeeks: [4, 8],
    altRoom: "G19",
    category: "Systems",
    accent: "#123a22",
    summary: "Hardware architecture, CPU cycles, memory hierarchy, binary systems, and OS concepts."
  },
  {
    code: "MATH 123",
    name: "Computational Mathematics",
    lecturer: "Mr. John Essuman",
    ROOM: "D4B",
    detail: "D4B (wks 1,5,9; D1)",
    day: "WED 7-9AM",
    dayKey: "WED",
    time: "7:00 – 9:00 AM",
    primaryWeeks: [1, 5, 9],
    altRoom: "D1",
    category: "Mathematics",
    accent: "#123a22",
    summary: "Number systems, matrices, linear equations, and numerical computation methods."
  },
  {
    code: "CIET 151",
    name: "Sociology of Technology",
    lecturer: "Dr. Seth Frimpong",
    ROOM: "D1",
    detail: "D1 (all weeks)",
    day: "FRI 11AM-1PM",
    dayKey: "FRI",
    time: "11:00 AM – 1:00 PM",
    primaryWeeks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    altRoom: null,
    category: "Society",
    accent: "#123a22",
    summary: "Digital ethics, human impact of computing, online communities, and technology policy."
  },
  {
    code: "CIMP 235",
    name: "Fundamentals of Mobile Computing",
    lecturer: "Dr. Wendy Jasmine Oduro-Kwarteng",
    ROOM: "G19",
    detail: "G19 (wks 4,8; D2B)",
    day: "FRI 1-3PM",
    dayKey: "FRI",
    time: "1:00 – 3:00 PM",
    primaryWeeks: [4, 8],
    altRoom: "D2B",
    category: "Mobile",
    accent: "#123a22",
    summary: "Mobile platforms, wireless networks, responsive UX constraints, and app lifecycles."
  }
];

export const TIMETABLE = {
  SUN: [],
  MON: [],
  TUE: [["7-9 AM", "CICS 111 - ROOM D1", "CICS 111"]],
  WED: [
    ["7-9 AM", "MATH 123 - ROOM D4B", "MATH 123"],
    ["11 AM-1 PM", "CIIS 151 - ROOM D4", "CIIS 151"]
  ],
  THU: [["1-3 PM", "CIIS 115 - ROOM D1", "CIIS 115"]],
  FRI: [
    ["9-11 AM", "MATH 127 - ROOM D2A", "MATH 127"],
    ["11 AM-1 PM", "CIET 151 - ROOM D1", "CIET 151"],
    ["1-3 PM", "CIMP 235 - ROOM G19", "CIMP 235"]
  ],
  SAT: []
};

export const PERIODS = [
  ["Week 1 (19-23 Oct)", "2026-10-19", 1],
  ["Week 2 (26-30 Oct)", "2026-10-26", 2],
  ["Week 3 (2-6 Nov)", "2026-11-02", 3],
  ["Week 4 (9-13 Nov)", "2026-11-09", 4],
  ["Mid-semester exams", "2026-11-16", 4],
  ["Mid-Semester Break (23-27 Nov)", "2026-11-23", 5],
  ["Week 6 (30 Nov-4 Dec)", "2026-11-30", 6],
  ["Week 7 (7-11 Dec)", "2026-12-07", 7],
  ["Week 8 (14-18 Dec)", "2026-12-14", 8],
  ["Christmas Break", "2026-12-21", 8],
  ["Week 9 (4-8 Jan)", "2027-01-04", 9],
  ["Week 10 (11-15 Jan)", "2027-01-11", 10],
  ["Semester ended", "2027-01-16", 10]
];

export const COURSE_MAP = Object.fromEntries(COURSES.map(c => [c.code, c]));

export function getRoomForWeek(courseCode, weekNumber) {
  const course = COURSE_MAP[courseCode];
  if (!course) return { room: "TBA", isAlt: false, rule: "" };
  const wk = Number(weekNumber) || 1;
  const isPrimary = !course.altRoom || course.primaryWeeks.includes(wk);
  return {
    room: isPrimary ? course.ROOM : course.altRoom,
    isAlt: Boolean(course.altRoom && !isPrimary),
    rule: course.detail
  };
}

export function getCurrentPeriodInfo(refDate = new Date()) {
  const today = `${refDate.getFullYear()}-${String(refDate.getMonth() + 1).padStart(2, "0")}-${String(refDate.getDate()).padStart(2, "0")}`;
  let current = { label: "Before Week 1", start: PERIODS[0][1], week: 1, index: -1, nextLabel: PERIODS[0][0], nextStart: PERIODS[0][1] };

  for (let i = 0; i < PERIODS.length; i++) {
    const [label, start, week] = PERIODS[i];
    if (start <= today) {
      const next = PERIODS[i + 1];
      current = {
        label,
        start,
        week,
        index: i,
        nextLabel: next ? next[0] : null,
        nextStart: next ? next[1] : null
      };
    }
  }

  const daysUntilNext = current.nextStart
    ? Math.max(0, Math.ceil((new Date(current.nextStart + "T00:00:00") - refDate) / 864e5))
    : 0;

  const isBreak = /break|exam/i.test(current.label);
  const isChristmasBreak = /christmas/i.test(current.label);

  return {
    ...current,
    progressPct: Math.min(100, Math.max(5, Math.round((current.week / 10) * 100))),
    isBreak,
    breakLabel: current.label,
    resumeMessage: isChristmasBreak
      ? "Classes resume Week 9 on 4 Jan"
      : "Classes resume Week 6 on 30 Nov",
    isEnded: /ended/i.test(current.label),
    daysUntilNext
  };
}

export const AI_STARTERS = [
  { course: "MATH 127", mode: "ask", label: "Truth tables & De Morgan's Laws", prompt: "Explain De Morgan's Laws with a simple truth table example and how to apply them when simplifying boolean expressions." },
  { course: "CICS 111", mode: "ask", label: "Loops vs Recursion", prompt: "Compare for-loops, while-loops, and basic recursion with clear step-by-step pseudocode examples." },
  { course: "MATH 123", mode: "ask", label: "Matrix multiplication steps", prompt: "Walk me through multiplying a 2x3 matrix by a 3x2 matrix, including how to check if multiplication is valid." },
  { course: "CIIS 115", mode: "quiz", label: "CPU & memory revision quiz", prompt: "Create 5 exam-style revision questions covering the fetch-decode-execute cycle, RAM vs ROM, and binary conversion." },
  { course: "CIMP 235", mode: "summarize", label: "Mobile computing notes recap", prompt: "Summarize the key differences between native, web, and hybrid mobile applications for a Level 100 exam." }
];