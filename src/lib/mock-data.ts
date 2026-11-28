export type Role = "admin" | "teacher" | "student";
export type Status = "pending" | "active" | "suspended";

export const currentTeacher = { id: "TCH-1001", name: "Dr. Ananya Rao", subject: "Physics" };
export const currentStudent = {
  id: "STU-1024",
  name: "Rohan Mehta",
  teachers: [
    { id: "TCH-1001", name: "Dr. Ananya Rao", subject: "Physics", status: "approved" as const },
    { id: "TCH-1007", name: "Prof. Kabir Sen", subject: "Mathematics", status: "pending" as const },
  ],
};

export const users = [
  { id: "TCH-1001", name: "Dr. Ananya Rao", role: "teacher" as Role, status: "active" as Status, joined: "2026-08-02" },
  { id: "TCH-1007", name: "Prof. Kabir Sen", role: "teacher" as Role, status: "active" as Status, joined: "2026-09-14" },
  { id: "TCH-1012", name: "Meera Iyer", role: "teacher" as Role, status: "pending" as Status, joined: "2026-11-20" },
  { id: "STU-1024", name: "Rohan Mehta", role: "student" as Role, status: "active" as Status, joined: "2026-09-01" },
  { id: "STU-1031", name: "Priya Nair", role: "student" as Role, status: "active" as Status, joined: "2026-09-05" },
  { id: "STU-1045", name: "Arjun Das", role: "student" as Role, status: "pending" as Status, joined: "2026-11-24" },
  { id: "STU-1048", name: "Sneha Paul", role: "student" as Role, status: "suspended" as Status, joined: "2026-10-11" },
  { id: "STU-1052", name: "Vikram Joshi", role: "student" as Role, status: "pending" as Status, joined: "2026-11-25" },
];

export const verificationQueue = [
  { id: "STU-1045", name: "Arjun Das", requested: "Today, 09:12" },
  { id: "STU-1052", name: "Vikram Joshi", requested: "Today, 10:04" },
  { id: "STU-1056", name: "Isha Kapoor", requested: "Yesterday, 18:40" },
];

export type Material = {
  id: string; title: string; subject: string; size: string;
  topic?: string; folder?: string; file?: Attachment;
  available: boolean; download: boolean; share: boolean; antiScreenshot: boolean;
  content: string;
};
export const materials: Material[] = [
  { id: "m1", title: "Newton's Laws — Complete Notes", subject: "Physics", topic: "Laws of Motion", folder: "Mechanics", size: "2.4 MB", available: true, download: false, share: false, antiScreenshot: true,
    content: "First Law (Inertia): A body remains at rest or in uniform motion unless acted on by an external net force.\n\nSecond Law: The net force on a body equals the rate of change of its momentum, F = ma for constant mass.\n\nThird Law: For every action there is an equal and opposite reaction. Forces always occur in pairs acting on different bodies.\n\nApplications: friction, tension in strings, motion on inclined planes, and rocket propulsion." },
  { id: "m2", title: "Work, Energy & Power", subject: "Physics", topic: "Energy", folder: "Mechanics", size: "1.8 MB", available: true, download: true, share: true, antiScreenshot: false,
    content: "Work W = F·d·cosθ. Kinetic energy K = ½mv². Work–energy theorem: net work equals change in kinetic energy. Power P = W/t, measured in watts." },
  { id: "m3", title: "Rotational Dynamics (Draft)", subject: "Physics", topic: "Rotational Dynamics", folder: "Rotation", size: "3.1 MB", available: false, download: false, share: false, antiScreenshot: true, content: "" },
];

export type ExamType = "MOCK" | "QUIZ" | "PIQ";
export type Attachment = { name: string; url: string; kind: "image" | "document"; sizeMB: number };
export type Question = { id: string; text: string; options: string[]; correct: number; explanation: string; topic: string; explanationFile?: Attachment };
export type Exam = {
  id: string; title: string; type: ExamType; scheduledAt: string; duration: number;
  marks: number; negative: number; selfPractice: boolean; camera: boolean; questions: Question[];
  /** days students can see the paper after the exam ends */
  reviewDays?: number;
  /** minutes after start when joining is still allowed */
  joinWindow?: number;
};

const q: Question[] = [
  { id: "q1", topic: "Laws of Motion", text: "A body continues in its state of rest or uniform motion unless acted upon by an external force. This is:", options: ["Newton's First Law", "Newton's Second Law", "Newton's Third Law", "Law of Gravitation"], correct: 0,
    explanation: "Right: the First Law defines inertia — no net force means no change in motion. Wrong: the Second Law quantifies force (F = ma), the Third Law is about action–reaction pairs, and gravitation describes attraction between masses." },
  { id: "q2", topic: "Laws of Motion", text: "A net force of 20 N acts on a 4 kg mass. Its acceleration is:", options: ["80 m/s²", "5 m/s²", "0.2 m/s²", "24 m/s²"], correct: 1,
    explanation: "Right: a = F/m = 20/4 = 5 m/s². Wrong: 80 multiplies instead of dividing, 0.2 inverts the ratio, and 24 adds the numbers." },
  { id: "q3", topic: "Energy", text: "The kinetic energy of a 2 kg ball moving at 3 m/s is:", options: ["6 J", "9 J", "18 J", "3 J"], correct: 1,
    explanation: "Right: K = ½mv² = ½ × 2 × 9 = 9 J. Wrong: 6 J uses mv, 18 J forgets the ½, and 3 J has no physical basis here." },
  { id: "q4", topic: "Energy", text: "SI unit of power is:", options: ["Joule", "Newton", "Watt", "Pascal"], correct: 2,
    explanation: "Right: power is energy per time, J/s = watt. Wrong: joule is energy, newton is force, pascal is pressure." },
  { id: "q5", topic: "Laws of Motion", text: "When you push a wall, the wall pushes back on you. This illustrates:", options: ["Inertia", "Action–reaction pairs", "Friction", "Momentum conservation only"], correct: 1,
    explanation: "Right: the Third Law — forces come in equal and opposite pairs on different bodies. Wrong: inertia is resistance to change, friction opposes sliding, and momentum conservation is a consequence, not the direct illustration." },
];

export const exams: Exam[] = [
  { id: "e1", title: "Laws of Motion — Practice Quiz", type: "QUIZ", scheduledAt: "2026-11-26T09:00:00Z", duration: 10, marks: 4, negative: 1, selfPractice: true, camera: false, questions: q },
  { id: "e2", title: "Physics Full Mock Test #3", type: "MOCK", scheduledAt: "2026-11-28T04:30:00Z", duration: 60, marks: 4, negative: 1, selfPractice: false, camera: true, questions: q, reviewDays: 7, joinWindow: 15 },
  { id: "e3", title: "PIQ — Personal Information Round", type: "PIQ", scheduledAt: "2026-12-02T06:00:00Z", duration: 20, marks: 1, negative: 0, selfPractice: false, camera: true, questions: q.slice(0, 3), reviewDays: 3, joinWindow: 10 },
];

export const leaderboard = [
  { id: "STU-1031", name: "Priya Nair", score: 92 },
  { id: "STU-1024", name: "Rohan Mehta", score: 87 },
  { id: "STU-1039", name: "Aditya Roy", score: 81 },
  { id: "STU-1041", name: "Kavya Shah", score: 76 },
];

export const violations = [
  { student: "STU-1039", exam: "Physics Full Mock Test #2", type: "Tab switch", at: "Nov 22, 10:14" },
  { student: "STU-1041", exam: "Physics Full Mock Test #2", type: "Fullscreen exit", at: "Nov 22, 10:31" },
  { student: "STU-1039", exam: "Laws of Motion Quiz", type: "Tab switch", at: "Nov 20, 16:02" },
];

export const performance = [
  { label: "Mock Tests", value: 78 },
  { label: "Quizzes", value: 86 },
  { label: "PIQ", value: 64 },
];
export const weakTopics = [
  { topic: "Rotational Dynamics", accuracy: 48 },
  { topic: "Energy", accuracy: 71 },
  { topic: "Laws of Motion", accuracy: 89 },
];

export function scoreExam(exam: Exam, answers: Record<string, number | undefined>) {
  let correct = 0, wrong = 0, unattempted = 0;
  for (const qq of exam.questions) {
    const a = answers[qq.id];
    if (a === undefined) unattempted++;
    else if (a === qq.correct) correct++;
    else wrong++;
  }
  const score = correct * exam.marks - wrong * exam.negative;
  const total = exam.questions.length * exam.marks;
  const accuracy = correct + wrong === 0 ? 0 : Math.round((correct / (correct + wrong)) * 100);
  return { correct, wrong, unattempted, score, total, accuracy };
}

export function updateExam(id: string, patch: Partial<Exam>) {
  const i = exams.findIndex((e) => e.id === id);
  const exam = exams[i];
  if (exam) exams[i] = { ...exam, ...patch };
}
export function removeExam(id: string) {
  const i = exams.findIndex((e) => e.id === id);
  if (i >= 0) exams.splice(i, 1);
}

/** Students may join only until start + joinWindow minutes (no window = until exam ends). */
export function canJoinExam(exam: Exam, now: Date) {
  if (exam.selfPractice) return "open" as const;
  const start = new Date(exam.scheduledAt).getTime();
  const t = now.getTime();
  if (t < start) return "not-started" as const;
  const limit = start + Math.min(exam.joinWindow ?? exam.duration, exam.duration) * 60000;
  if (t >= start + exam.duration * 60000) return "closed" as const;
  return t <= limit ? ("open" as const) : ("closed" as const);
}

/** Paper visible for reviewDays after the exam ends (no setting = always). */
export function canViewPaper(exam: Exam, now: Date) {
  if (exam.reviewDays === undefined) return true;
  const end = new Date(exam.scheduledAt).getTime() + exam.duration * 60000;
  return now.getTime() <= end + exam.reviewDays * 86400000;
}

export const DOUBT_LIFETIME_DAYS = 4;
export const DOUBT_REMINDER_HOURS = 24;
export function doubtTimeline(createdAt: Date) {
  const deleteAt = new Date(createdAt.getTime() + DOUBT_LIFETIME_DAYS * 86400000);
  const remindAt = new Date(deleteAt.getTime() - DOUBT_REMINDER_HOURS * 3600000);
  return { remindAt, deleteAt };
}

export type Person = { id: string; name: string; email: string; phone: string; address: string; school?: string };
export const people: Record<string, Person> = {
  "TCH-1001": { id: "TCH-1001", name: "Dr. Ananya Rao", email: "ananya.rao@example.com", phone: "+91 98300 11001", address: "12 Lake Road, Kolkata 700029", school: "Physics · 11 yrs teaching" },
  "TCH-1007": { id: "TCH-1007", name: "Prof. Kabir Sen", email: "kabir.sen@example.com", phone: "+91 98300 11007", address: "8 Park Street, Kolkata 700016", school: "Mathematics · 7 yrs" },
  "TCH-1012": { id: "TCH-1012", name: "Meera Iyer", email: "meera.iyer@example.com", phone: "+91 98300 11012", address: "44 MG Road, Bengaluru 560001", school: "Chemistry · 4 yrs" },
  "STU-1024": { id: "STU-1024", name: "Rohan Mehta", email: "rohan.m@example.com", phone: "+91 90070 21024", address: "3 Salt Lake Sec V, Kolkata 700091", school: "Class 12 · DPS Ruby Park" },
  "STU-1031": { id: "STU-1031", name: "Priya Nair", email: "priya.n@example.com", phone: "+91 90070 21031", address: "19 Ballygunge Place, Kolkata 700019", school: "Class 12 · South Point" },
  "STU-1045": { id: "STU-1045", name: "Arjun Das", email: "arjun.d@example.com", phone: "+91 90070 21045", address: "7 Behala Chowrasta, Kolkata 700034", school: "Class 11 · Don Bosco" },
  "STU-1048": { id: "STU-1048", name: "Sneha Paul", email: "sneha.p@example.com", phone: "+91 90070 21048", address: "22 Dum Dum Road, Kolkata 700030", school: "Class 12 · Loreto House" },
  "STU-1052": { id: "STU-1052", name: "Vikram Joshi", email: "vikram.j@example.com", phone: "+91 90070 21052", address: "5 New Town AA-I, Kolkata 700156", school: "Class 11 · Delhi Public School" },
  "STU-1056": { id: "STU-1056", name: "Isha Kapoor", email: "isha.k@example.com", phone: "+91 90070 21056", address: "60 Howrah Maidan, Howrah 711101", school: "Class 12 · St. Thomas" },
};

export type StorageItem = { id: string; owner: string; kind: "Note" | "Exam paper" | "Exam history" | "Doubt file" | "Answer diagram"; name: string; sizeMB: number; date: string };
export const storageItems: StorageItem[] = [
  { id: "s1", owner: "TCH-1001", kind: "Note", name: "Newton's Laws — Complete Notes", sizeMB: 2.4, date: "2026-10-02" },
  { id: "s2", owner: "TCH-1001", kind: "Note", name: "Work, Energy & Power", sizeMB: 1.8, date: "2026-10-09" },
  { id: "s3", owner: "TCH-1001", kind: "Note", name: "Rotational Dynamics (Draft)", sizeMB: 3.1, date: "2026-11-18" },
  { id: "s4", owner: "TCH-1007", kind: "Note", name: "Calculus Formula Book.pdf", sizeMB: 12.6, date: "2026-09-21" },
  { id: "s5", owner: "TCH-1007", kind: "Exam history", name: "Maths Mock #1 — 48 answer sheets", sizeMB: 7.9, date: "2026-10-30" },
  { id: "s6", owner: "TCH-1001", kind: "Exam history", name: "Physics Mock #2 — 36 answer sheets", sizeMB: 5.2, date: "2026-11-22" },
  { id: "s7", owner: "STU-1024", kind: "Doubt file", name: "inclined-plane-doubt.jpg", sizeMB: 1.1, date: "2026-11-26" },
  { id: "s8", owner: "TCH-1001", kind: "Answer diagram", name: "free-body-diagram.png", sizeMB: 0.6, date: "2026-11-15" },
  { id: "s9", owner: "TCH-1012", kind: "Note", name: "Organic Chemistry Lecture Video Notes.pdf", sizeMB: 24.3, date: "2026-11-21" },
];
