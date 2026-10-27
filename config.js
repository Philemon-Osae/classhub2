export const SUPABASE_URL = "https://tfndjpwviuyqpudwtmjf.supabase.co";
export const SUPABASE_KEY = "sb_publishable_VKBTHK552bDlDWctOoGn-Q_4Qk_7-3q";

export const COURSES = [
 {code:"MATH 127", name:"Discrete Mathematics", lecturer:"Dr. Isaac Akoto", ROOM:"D2A", detail:"D2A (wks 2,4,6,8,10; D4A)", day:"FRI 9-11AM"},
 {code:"CICS 111", name:"Principles of Programming", lecturer:"Mr. Julius Xenyo", ROOM:"D1", detail:"D1 (wks 1,5,9; G19)", day:"TUE 7-9AM"},
 {code:"FREN 171", name:"Functional French", lecturer:"Dr. Michael Owusu Tabiri", ROOM:"General Studies", note:"Campus wks 4 & 8, online other weeks"},
 {code:"CIIS 151", name:"Microcomputer Applications", lecturer:"Ms. Rickma Salley", ROOM:"D4", day:"WED 11AM-1PM"},
 {code:"CIIS 115", name:"Introduction to Computer Systems", lecturer:"Mr. Philip Angua", ROOM:"D1", detail:"D1 (wks 4,8; G19)", day:"THU 1-3PM"},
 {code:"GEN AFR", name:"African Studies", lecturer:"Dr. Boahemaa Brenya", ROOM:"General Studies", note:"Campus wks 4 & 8, online other weeks"},
 {code:"MATH 123", name:"Computational Mathematics", lecturer:"Mr. John Essuman", ROOM:"D4B", detail:"D4B (wks 1,5,9; D1)", day:"WED 7-9AM"},
 {code:"CIET 151", name:"Sociology of Technology", lecturer:"Dr. Seth Frimpong", ROOM:"D1", day:"FRI 11AM-1PM"},
 {code:"CIMP 235", name:"Fundamentals of Mobile Computing", lecturer:"Dr. Wendy Jasmine Oduro-Kwarteng", ROOM:"G19", detail:"G19 (wks 4,8; D2B)", day:"FRI 1-3PM"}
];

export const TIMETABLE = {
 MON: [], // FREE per new GCTU image - no class
 TUE: [["7-9 AM","CICS 111 Principles of Programming - ROOM D1"]],
 WED: [["7-9 AM","MATH 123 Computational Mathematics - ROOM D4B"], ["11 AM-1 PM","CIIS 151 Microcomputer Applications - ROOM D4"]],
 THU: [["1-3 PM","CIIS 115 Introduction to Computer Systems - ROOM D1"]],
 FRI: [["9-11 AM","MATH 127 Discrete Mathematics - ROOM D2A"], ["11 AM-1 PM","CIET 151 Sociology of Technology - ROOM D1"], ["1-3 PM","CIMP 235 Fundamentals of Mobile Computing - ROOM G19"]]
};

export const PERIODS = [
 ["Week 1 (19-23 Oct)","2026-10-19"],
 ["Week 2 (26-30 Oct)","2026-10-26"],
 ["Week 3 (2-6 Nov)","2026-11-02"],
 ["Week 4 (9-13 Nov)","2026-11-09"],
 ["Mid-semester exams, no lectures (16-22 Nov)","2026-11-16"],
 ["Week 5 (23-27 Nov)","2026-11-23"],
 ["Week 6 (30 Nov-4 Dec)","2026-11-30"],
 ["Week 7 (7-11 Dec)","2026-12-07"],
 ["Week 8 (14-18 Dec)","2026-12-14"],
 ["Christmas break (21 Dec-3 Jan)","2026-12-21"],
 ["Week 9 (4-8 Jan)","2027-01-04"],
 ["Week 10 (11-15 Jan)","2027-01-11"],
 ["Semester ended","2027-01-16"]
];