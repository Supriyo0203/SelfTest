import { describe, it, expect } from "vitest";
import { exams, scoreExam } from "./mock-data";

describe("negative marking", () => {
  const exam = exams[0]!; // +4 / -1, 5 questions
  it("subtracts negative marks for wrong answers", () => {
    // q1 correct, q2 wrong, rest unattempted
    expect(scoreExam(exam, { q1: 0, q2: 0 }).score).toBe(3);
  });
  it("unattempted questions score zero", () => {
    expect(scoreExam(exam, {}).score).toBe(0);
  });
});
