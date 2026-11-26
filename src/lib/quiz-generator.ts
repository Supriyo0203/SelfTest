import { exams, type Exam, type Question } from "@/lib/mock-data";

export type Difficulty = "easy" | "medium" | "hard";
type Seed = { text: string; options: string[]; correct: number; why: string; level: Difficulty };

// Sample question bank used until the real AI is connected.
const bank: Record<string, Seed[]> = {
  "laws of motion": [
    { level: "easy", text: "Which law of Newton defines inertia?", options: ["First", "Second", "Third", "None"], correct: 0, why: "The First Law says a body keeps its state unless a net force acts." },
    { level: "medium", text: "A 10 N net force acts on 2 kg. Acceleration?", options: ["20 m/s²", "5 m/s²", "0.2 m/s²", "12 m/s²"], correct: 1, why: "a = F/m = 10/2 = 5 m/s²." },
    { level: "hard", text: "A 5 kg block on a frictionless 30° incline. Its acceleration (g = 10)?", options: ["10 m/s²", "8.66 m/s²", "5 m/s²", "2.5 m/s²"], correct: 2, why: "a = g·sin30° = 10 × 0.5 = 5 m/s²." },
  ],
  energy: [
    { level: "easy", text: "SI unit of energy is:", options: ["Watt", "Joule", "Newton", "Pascal"], correct: 1, why: "Energy is measured in joules." },
    { level: "medium", text: "KE of 4 kg at 2 m/s:", options: ["8 J", "16 J", "4 J", "2 J"], correct: 0, why: "½ × 4 × 2² = 8 J." },
    { level: "hard", text: "A 1 kg ball falls 20 m from rest (g = 10). Speed at ground?", options: ["10 m/s", "20 m/s", "200 m/s", "14 m/s"], correct: 1, why: "v = √(2gh) = √400 = 20 m/s." },
  ],
  mathematics: [
    { level: "easy", text: "What is 15% of 200?", options: ["15", "30", "20", "35"], correct: 1, why: "0.15 × 200 = 30." },
    { level: "medium", text: "Derivative of x³?", options: ["x²", "3x²", "3x", "x⁴/4"], correct: 1, why: "d/dx xⁿ = n·xⁿ⁻¹ → 3x²." },
    { level: "hard", text: "∫₀¹ 2x dx equals:", options: ["2", "1", "0.5", "0"], correct: 1, why: "[x²]₀¹ = 1." },
  ],
  chemistry: [
    { level: "easy", text: "Chemical symbol of sodium:", options: ["So", "Na", "S", "Sd"], correct: 1, why: "From Latin 'natrium'." },
    { level: "medium", text: "pH of pure water at 25 °C:", options: ["0", "7", "14", "1"], correct: 1, why: "Neutral water has pH 7." },
    { level: "hard", text: "Hybridisation of carbon in ethyne:", options: ["sp³", "sp²", "sp", "dsp²"], correct: 2, why: "A triple bond means sp hybridisation." },
  ],
  biology: [
    { level: "easy", text: "Powerhouse of the cell:", options: ["Nucleus", "Mitochondria", "Ribosome", "Golgi body"], correct: 1, why: "Mitochondria make ATP." },
    { level: "medium", text: "DNA base pairs with adenine:", options: ["Cytosine", "Guanine", "Thymine", "Uracil"], correct: 2, why: "A pairs with T in DNA." },
    { level: "hard", text: "Site of the Calvin cycle:", options: ["Thylakoid", "Stroma", "Cytoplasm", "Matrix"], correct: 1, why: "Dark reactions happen in the chloroplast stroma." },
  ],
  "general knowledge": [
    { level: "easy", text: "Capital of Japan:", options: ["Osaka", "Tokyo", "Kyoto", "Seoul"], correct: 1, why: "Tokyo is the capital." },
    { level: "medium", text: "Largest ocean on Earth:", options: ["Atlantic", "Indian", "Pacific", "Arctic"], correct: 2, why: "The Pacific covers about a third of Earth." },
    { level: "hard", text: "Year the United Nations was founded:", options: ["1919", "1945", "1950", "1939"], correct: 1, why: "The UN Charter came into force in 1945." },
  ],
  history: [
    { level: "easy", text: "First Prime Minister of India:", options: ["Gandhi", "Nehru", "Patel", "Bose"], correct: 1, why: "Jawaharlal Nehru, 1947." },
    { level: "medium", text: "The French Revolution began in:", options: ["1789", "1689", "1815", "1848"], correct: 0, why: "Storming of the Bastille, 1789." },
    { level: "hard", text: "Battle of Plassey was fought in:", options: ["1757", "1764", "1857", "1526"], correct: 0, why: "Clive defeated Siraj-ud-Daulah in 1757." },
  ],
  "computer science": [
    { level: "easy", text: "CPU stands for:", options: ["Central Processing Unit", "Computer Power Unit", "Core Program Utility", "Central Print Unit"], correct: 0, why: "Central Processing Unit." },
    { level: "medium", text: "Binary of decimal 5:", options: ["110", "101", "111", "100"], correct: 1, why: "4 + 1 = 101." },
    { level: "hard", text: "Average time complexity of binary search:", options: ["O(n)", "O(log n)", "O(n²)", "O(1)"], correct: 1, why: "It halves the range every step." },
  ],
};

export const worldTopics = ["Laws of Motion", "Energy", "Mathematics", "Chemistry", "Biology", "General Knowledge", "History", "Computer Science"];

export function generateQuestions(topic: string, difficulty: Difficulty | "mixed", count: number): Question[] {
  const key = topic.trim().toLowerCase();
  const pool = bank[key] ?? Object.entries(bank).find(([k]) => key.includes(k) || k.includes(key))?.[1];
  const ordered = pool ? [...pool.filter((s) => difficulty === "mixed" || s.level === difficulty), ...pool.filter((s) => difficulty !== "mixed" && s.level !== difficulty)] : [];
  return Array.from({ length: count }, (_, i) => {
    const s = ordered[i % Math.max(ordered.length, 1)];
    const n = Math.floor(i / Math.max(ordered.length, 1));
    if (s) return { id: `g${Date.now()}-${i}`, topic, text: n ? `${s.text} (variant ${n + 1})` : s.text, options: s.options, correct: s.correct, explanation: s.why };
    return { id: `g${Date.now()}-${i}`, topic, text: `${topic}: sample question ${i + 1} (${difficulty})`, options: ["Option A", "Option B", "Option C", "Option D"], correct: 0, explanation: `Sample answer for ${topic}. Real AI questions arrive once AI is connected.` };
  });
}

export function addExam(e: Omit<Exam, "id">): Exam {
  const exam = { ...e, id: `x${Date.now()}` };
  exams.push(exam);
  return exam;
}
