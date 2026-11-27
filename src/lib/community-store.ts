import { useSyncExternalStore } from "react";
import { doubtTimeline, type Attachment } from "./mock-data";

export type Comment = { by: string; name: string; text: string; at: string };
export type Announcement = { id: string; by: string; name: string; role: "admin" | "teacher"; text: string; at: string; comments: Comment[] };
export type Doubt = { id: string; student: string; studentName: string; teacher: string; text: string; file?: Attachment; createdAt: string; reply?: string };
export type Notice = { to: string; channel: "email" | "app"; text: string; at: string };

type State = { announcements: Announcement[]; doubts: Doubt[]; notices: Notice[]; doubtMaxMB: number; storageLimitMB: number };

const now = Date.now();
let state: State = {
  doubtMaxMB: 5,
  storageLimitMB: 100,
  notices: [],
  announcements: [
    { id: "a1", by: "ADMIN", name: "Platform Admin", role: "admin", text: "SelfTest will be under maintenance on Sunday 2–3 AM. Please avoid scheduling exams then.", at: new Date(now - 864e5).toISOString(),
      comments: [{ by: "TCH-1001", name: "Dr. Ananya Rao", text: "Noted, thanks!", at: new Date(now - 8e7).toISOString() }] },
    { id: "a2", by: "TCH-1001", name: "Dr. Ananya Rao", role: "teacher", text: "Physics Full Mock Test #3 is on Saturday. Revise Laws of Motion and Energy.", at: new Date(now - 36e5).toISOString(),
      comments: [{ by: "STU-1031", name: "Priya Nair", text: "Will rotational dynamics come too?", at: new Date(now - 18e5).toISOString() }] },
  ],
  doubts: [
    { id: "d1", student: "STU-1024", studentName: "Rohan Mehta", teacher: "TCH-1001", text: "Why is friction not included in the free body diagram in Q4?", createdAt: new Date(now - 2 * 864e5).toISOString() },
    { id: "d2", student: "STU-1031", studentName: "Priya Nair", teacher: "TCH-1001", text: "Please check my working for the inclined plane problem.", createdAt: new Date(now - 3.2 * 864e5).toISOString(),
      file: { name: "inclined-plane.jpg", url: "", kind: "image", sizeMB: 1.1 } },
  ],
};
const subs = new Set<() => void>();
const set = (fn: (s: State) => State) => { state = fn(state); subs.forEach((f) => f()); };
export const useCommunity = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state, () => state);

export const classStudents = ["STU-1024", "STU-1031", "STU-1039", "STU-1041"];
export const allTeachers = ["TCH-1001", "TCH-1007", "TCH-1012"];

export function postAnnouncement(a: Omit<Announcement, "id" | "at" | "comments">) {
  const at = new Date().toISOString();
  const notices: Notice[] = a.role === "teacher"
    ? classStudents.map((to) => ({ to, channel: "email", text: `New announcement from ${a.name}`, at }))
    : allTeachers.map((to) => ({ to, channel: "app", text: "New announcement from Platform Admin", at }));
  set((s) => ({ ...s, announcements: [{ ...a, id: crypto.randomUUID(), at, comments: [] }, ...s.announcements], notices: [...notices, ...s.notices] }));
  return notices.length;
}
export function addComment(id: string, c: Omit<Comment, "at">) {
  set((s) => ({ ...s, announcements: s.announcements.map((a) => a.id === id ? { ...a, comments: [...a.comments, { ...c, at: new Date().toISOString() }] } : a) }));
}
export function askDoubt(d: Omit<Doubt, "id" | "createdAt">) {
  set((s) => ({ ...s, doubts: [{ ...d, id: crypto.randomUUID(), createdAt: new Date().toISOString() }, ...s.doubts] }));
}
export function replyDoubt(id: string, reply: string) { set((s) => ({ ...s, doubts: s.doubts.map((d) => d.id === id ? { ...d, reply } : d) })); }
export function deleteDoubt(id: string) { set((s) => ({ ...s, doubts: s.doubts.filter((d) => d.id !== id) })); }
export function setDoubtMax(mb: number) { set((s) => ({ ...s, doubtMaxMB: mb })); }
export function setStorageLimit(mb: number) { set((s) => ({ ...s, storageLimitMB: mb })); }

export function doubtStatus(d: Doubt, at = new Date()) {
  const { remindAt, deleteAt } = doubtTimeline(new Date(d.createdAt));
  const hoursLeft = Math.max(0, Math.round((deleteAt.getTime() - at.getTime()) / 36e5));
  return { hoursLeft, reminderSent: at >= remindAt, deleteAt };
}
