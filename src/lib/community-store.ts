import { useSyncExternalStore } from 'react';
import { doubtTimeline, materials, exams, storageItems, removeExam, type Material, type Exam, type Attachment, type StorageItem } from './mock-data';
import { hasStorageRoom, isAllowedDoubtFile, canCommentOnAnnouncement } from './platform-rules';

export type Comment = { by: string; name: string; text: string; at: string };
export type Announcement = { id: string; by: string; name: string; role: 'admin' | 'teacher'; text: string; at: string; comments: Comment[] };
export type Doubt = { id: string; student: string; studentName: string; teacher: string; text: string; file?: Attachment; createdAt: string; reply?: string };
export type Notice = { to: string; channel: 'email' | 'app'; text: string; at: string; eventId: string };
export type Attempt = { id: string; examId: string; student: string; answers: Record<string, number | undefined>; violations: number; forfeit: boolean; submittedAt: string };
type State = { announcements: Announcement[]; doubts: Doubt[]; notices: Notice[]; doubtMaxMB: number; storageLimitMB: number; notes: Material[]; storage: StorageItem[]; attempts: Attempt[]; examRevision: number };
const initial: State = {
  doubtMaxMB: 5, storageLimitMB: 100, notices: [], notes: materials, storage: storageItems.filter((i) => !['s1', 's2', 's3', 's7'].includes(i.id)), attempts: [], examRevision: 0,
  announcements: [
    { id: 'a1', by: 'ADMIN', name: 'Platform Admin', role: 'admin', text: 'SelfTest will be under maintenance on Sunday 2–3 AM. Please avoid scheduling exams then.', at: '2026-11-26T10:00:00Z', comments: [{ by: 'TCH-1001', name: 'Dr. Ananya Rao', text: 'Noted, thanks!', at: '2026-11-26T11:00:00Z' }] },
    { id: 'a2', by: 'TCH-1001', name: 'Dr. Ananya Rao', role: 'teacher', text: 'Physics Full Mock Test #3 is on Saturday. Revise Laws of Motion and Energy.', at: '2026-11-27T10:00:00Z', comments: [{ by: 'STU-1031', name: 'Priya Nair', text: 'Will rotational dynamics come too?', at: '2026-11-27T10:30:00Z' }] },
  ],
  doubts: [
    { id: 'd1', student: 'STU-1024', studentName: 'Rohan Mehta', teacher: 'TCH-1001', text: 'Why is friction not included in the free body diagram in Q4?', createdAt: '2026-11-25T10:00:00Z' },
    { id: 'd2', student: 'STU-1031', studentName: 'Priya Nair', teacher: 'TCH-1001', text: 'Please check my working for the inclined plane problem.', createdAt: '2026-11-24T10:00:00Z' },
  ],
};
let state = initial;
const subs = new Set<() => void>();
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const set = (fn: (s: State) => State) => { state = fn(state); subs.forEach((f) => f()); };
export const useCommunity = () => useSyncExternalStore(subscribe, () => state, () => initial);

export const classStudents = ['STU-1024', 'STU-1031', 'STU-1039', 'STU-1041'];
export const allTeachers = ['TCH-1001', 'TCH-1007', 'TCH-1012'];
export function visibleAnnouncements(me: { id: string; role: 'admin' | 'teacher' | 'student' }, teacherIds: string[] = []) {
  return state.announcements.filter((a) => me.role === 'admin' ? a.role === 'admin' : me.role === 'teacher' ? a.role === 'admin' || a.by === me.id : a.role === 'teacher' && teacherIds.includes(a.by));
}
export function postAnnouncement(a: Omit<Announcement, 'id' | 'at' | 'comments'>) {
  const at = new Date().toISOString(); const id = crypto.randomUUID();
  const recipients = a.role === 'teacher' ? classStudents : allTeachers;
  const notices: Notice[] = recipients.map((to) => ({ to, channel: a.role === 'teacher' ? 'email' : 'app', text: `New announcement from ${a.name}`, at, eventId: id }));
  set((s) => ({ ...s, announcements: [{ ...a, id, at, comments: [] }, ...s.announcements], notices: [...notices, ...s.notices] }));
  return recipients.length;
}
export function addComment(id: string, c: Omit<Comment, 'at'>) {
  const a = state.announcements.find((x) => x.id === id);
  const role = c.by.startsWith('TCH-') ? 'teacher' : 'student';
  if (!a || !canCommentOnAnnouncement(role, a.role) || (role === 'student' && !classStudents.includes(c.by))) return;
  set((s) => ({ ...s, announcements: s.announcements.map((x) => x.id === id ? { ...x, comments: [...x.comments, { ...c, at: new Date().toISOString() }] } : x) }));
}
export function storageInventory(s: State = state): StorageItem[] {
  return [
    ...s.storage,
    ...s.notes.map((n) => ({ id: `note:${n.id}`, owner: 'TCH-1001', kind: 'Note' as const, name: n.title, sizeMB: n.file?.sizeMB ?? (parseFloat(n.size) || 0), date: '2026-11-27' })),
    ...s.doubts.filter((d) => d.file).map((d) => ({ id: `doubt:${d.id}`, owner: d.student, kind: 'Doubt file' as const, name: d.file?.name ?? '', sizeMB: d.file?.sizeMB ?? 0, date: d.createdAt.slice(0, 10) })),
    ...exams.map((e) => ({ id: `exam:${e.id}`, owner: 'TCH-1001', kind: 'Exam paper' as const, name: e.title, sizeMB: JSON.stringify(e).length / 1e6, date: e.scheduledAt.slice(0, 10) })),
    ...exams.flatMap((e) => e.questions.filter((q) => q.explanationFile).map((q) => ({ id: `diagram:${e.id}:${q.id}`, owner: 'TCH-1001', kind: 'Answer diagram' as const, name: q.explanationFile?.name ?? '', sizeMB: q.explanationFile?.sizeMB ?? 0, date: e.scheduledAt.slice(0, 10) }))),
    ...s.attempts.map((a) => ({ id: `attempt:${a.id}`, owner: a.student, kind: 'Exam history' as const, name: `${exams.find((e) => e.id === a.examId)?.title ?? 'Exam'} — submission`, sizeMB: JSON.stringify(a).length / 1e6, date: a.submittedAt.slice(0, 10) })),
  ];
}
export function storageUsed() { return storageInventory().reduce((sum, i) => sum + i.sizeMB, 0); }
export function checkStorage(sizeMB: number) { return hasStorageRoom(storageUsed(), sizeMB, state.storageLimitMB); }
export function addNote(note: Material) {
  if (!checkStorage(note.file?.sizeMB ?? (parseFloat(note.size) || 0))) return false;
  set((s) => ({ ...s, notes: [note, ...s.notes] })); return true;
}
const revoke = (f?: Attachment) => { if (f?.url.startsWith('blob:')) URL.revokeObjectURL(f.url); };
export function deleteNote(id: string) { revoke(state.notes.find((n) => n.id === id)?.file); set((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) })); }
export function toggleNote(id: string, key: keyof Pick<Material, 'available' | 'download' | 'share' | 'antiScreenshot'>) { set((s) => ({ ...s, notes: s.notes.map((n) => n.id === id ? { ...n, [key]: !n[key] } : n) })); }
export function askDoubt(d: Omit<Doubt, 'id' | 'createdAt'>) {
  if (!d.teacher || !classStudents.includes(d.student)) return 'You need an approved classroom first.';
  if (d.file && !isAllowedDoubtFile(d.file.sizeMB * 1e6, state.doubtMaxMB)) return `File exceeds ${state.doubtMaxMB} MB.`;
  if (!checkStorage(d.file?.sizeMB ?? 0)) return 'Storage limit reached. Ask your teacher to contact admin.';
  set((s) => ({ ...s, doubts: [{ ...d, id: crypto.randomUUID(), createdAt: new Date().toISOString() }, ...s.doubts] })); return null;
}
export function replyDoubt(id: string, reply: string) { set((s) => ({ ...s, doubts: s.doubts.map((d) => d.id === id ? { ...d, reply } : d) })); }
export function deleteDoubt(id: string) { revoke(state.doubts.find((d) => d.id === id)?.file); set((s) => ({ ...s, doubts: s.doubts.filter((d) => d.id !== id) })); }
export function setDoubtMax(mb: number) { if (Number.isFinite(mb) && mb > 0) set((s) => ({ ...s, doubtMaxMB: mb })); }
export function setStorageLimit(mb: number) { if (Number.isFinite(mb) && mb > 0) set((s) => ({ ...s, storageLimitMB: mb })); }
export function refreshExams() { set((s) => ({ ...s, examRevision: s.examRevision + 1 })); }
export function deleteStorageItem(id: string) {
  if (id.startsWith('note:')) return deleteNote(id.slice(5));
  if (id.startsWith('doubt:')) return deleteDoubt(id.slice(6));
  if (id.startsWith('exam:')) { removeExam(id.slice(5)); set((s) => ({ ...s, attempts: s.attempts.filter((a) => a.examId !== id.slice(5)), examRevision: s.examRevision + 1 })); return; }
  if (id.startsWith('attempt:')) { set((s) => ({ ...s, attempts: s.attempts.filter((a) => a.id !== id.slice(8)) })); return; }
  if (id.startsWith('diagram:')) {
    const [, examId, questionId] = id.split(':'); const e = exams.find((x) => x.id === examId); const q = e?.questions.find((x) => x.id === questionId);
    if (q) { revoke(q.explanationFile); delete q.explanationFile; refreshExams(); } return;
  }
  set((s) => ({ ...s, storage: s.storage.filter((i) => i.id !== id) }));
}
export function saveAttempt(a: Omit<Attempt, 'id' | 'submittedAt'>) {
  const attempt = { ...a, id: crypto.randomUUID(), submittedAt: new Date().toISOString() };
  set((s) => ({ ...s, attempts: [...s.attempts.filter((x) => x.examId !== a.examId || x.student !== a.student), attempt] }));
}
export function processDoubtExpiry(at = new Date()) {
  const expired = state.doubts.filter((d) => doubtStatus(d, at).deleteAt <= at);
  const reminders: Notice[] = state.doubts.filter((d) => {
    const status = doubtStatus(d, at); return status.reminderDue && !status.expired && !state.notices.some((n) => n.eventId === `reminder:${d.id}`);
  }).map((d) => ({ to: d.student, channel: 'email', text: 'Your doubt will delete in less than 24 hours. Email sending is not connected.', eventId: `reminder:${d.id}`, at: at.toISOString() }));
  if (!expired.length && !reminders.length) return;
  expired.forEach((d) => revoke(d.file));
  set((s) => ({ ...s, doubts: s.doubts.filter((d) => !expired.some((e) => e.id === d.id)), notices: [...reminders, ...s.notices] }));
}
export function doubtStatus(d: Pick<Doubt, 'createdAt'>, at = new Date()) {
  const { remindAt, deleteAt } = doubtTimeline(new Date(d.createdAt));
  return { hoursLeft: Math.max(0, Math.ceil((deleteAt.getTime() - at.getTime()) / 36e5)), reminderDue: at >= remindAt, expired: at >= deleteAt, deleteAt };
}
