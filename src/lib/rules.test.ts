import { describe, it, expect } from "vitest";
import { canJoinExam, canViewPaper, doubtTimeline, type Exam } from "./mock-data";

const base: Exam = { id: "t", title: "T", type: "MOCK", scheduledAt: "2026-11-28T10:00:00Z", duration: 60, marks: 4, negative: 1, selfPractice: false, camera: true, questions: [], joinWindow: 15, reviewDays: 3 };

describe("join time limit", () => {
  it("allows joining 15 minutes after start", () => expect(canJoinExam(base, new Date("2026-11-28T10:15:00Z"))).toBe("open"));
  it("blocks joining after the max join time", () => expect(canJoinExam(base, new Date("2026-11-28T10:16:00Z"))).toBe("closed"));
  it("blocks joining before start", () => expect(canJoinExam(base, new Date("2026-11-28T09:59:00Z"))).toBe("not-started"));
});

describe("paper review days", () => {
  it("paper visible within 3 days after the exam ends", () => expect(canViewPaper(base, new Date("2026-12-01T10:59:00Z"))).toBe(true));
  it("paper hidden after 3 days", () => expect(canViewPaper(base, new Date("2026-12-01T11:01:00Z"))).toBe(false));
});

describe("doubts", () => {
  it("delete after 4 days, reminder 1 day before", () => {
    const t = doubtTimeline(new Date("2026-11-27T00:00:00Z"));
    expect(t.deleteAt.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(t.remindAt.toISOString()).toBe("2026-11-30T00:00:00.000Z");
  });
});
