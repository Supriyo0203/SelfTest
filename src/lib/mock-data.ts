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
  topic?: string; folder?: string;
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
export type Question = { id: string; text: string; options: string[]; correct: number; explanation: string; topic: string };
export type Exam = {
  id: string; title: string; type: ExamType; scheduledAt: string; duration: number;
  marks: number; negative: number; selfPractice: boolean; camera: boolean; questions: Question[];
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
  { id: "e2", title: "Physics Full Mock Test #3", type: "MOCK", scheduledAt: "2026-11-28T04:30:00Z", duration: 60, marks: 4, negative: 1, selfPractice: false, camera: true, questions: q },
  { id: "e3", title: "PIQ — Personal Information Round", type: "PIQ", scheduledAt: "2026-12-02T06:00:00Z", duration: 20, marks: 1, negative: 0, selfPractice: false, camera: true, questions: q.slice(0, 3) },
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
