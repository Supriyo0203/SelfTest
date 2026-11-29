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

import { validateExamSettings, hasStorageRoom, isAllowedDoubtFile, canCommentOnAnnouncement, matchesStorageSize } from "./platform-rules";
describe("platform rules", () => {
  it("rejects a join window longer than the exam", () => expect(validateExamSettings({ ...base, joinWindow: 61 })).not.toBeNull());
  it("blocks uploads above the max storage limit", () => expect(hasStorageRoom(99, 2, 100)).toBe(false));
  it("allows a doubt file exactly at the admin limit", () => expect(isAllowedDoubtFile(5e6, 5)).toBe(true));
  it("rejects a doubt file above the admin limit", () => expect(isAllowedDoubtFile(5e6 + 1, 5)).toBe(false));
  it("teachers comment on admin announcements", () => expect(canCommentOnAnnouncement("teacher", "admin")).toBe(true));
  it("students comment on teacher announcements only", () => expect(canCommentOnAnnouncement("student", "admin")).toBe(false));
  it("filters items less than 5 MB", () => expect(matchesStorageSize(5, "less", 5)).toBe(false));
});
