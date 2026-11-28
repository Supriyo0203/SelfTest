import type { Exam, Role } from './mock-data';

export function validateExamSettings(exam: Pick<Exam, 'duration' | 'marks' | 'negative' | 'scheduledAt' | 'joinWindow' | 'reviewDays'>) {
  if (!Number.isInteger(exam.duration) || exam.duration <= 0) return 'Exam duration must be a positive number of minutes.';
  if (!Number.isFinite(exam.marks) || exam.marks <= 0 || !Number.isFinite(exam.negative) || exam.negative < 0) return 'Check the marks for correct and wrong answers.';
  if (!Number.isFinite(Date.parse(exam.scheduledAt))) return 'Choose a valid exam date and time.';
  if (exam.joinWindow !== undefined && (!Number.isInteger(exam.joinWindow) || exam.joinWindow < 0 || exam.joinWindow > exam.duration)) return 'The joining window must be between zero and the exam duration.';
  if (exam.reviewDays !== undefined && (!Number.isInteger(exam.reviewDays) || exam.reviewDays < 0)) return 'Paper viewing days must be zero or a positive whole number.';
  return null;
}
export function hasStorageRoom(usedMB: number, addedMB: number, limitMB: number) {
  return Number.isFinite(addedMB) && addedMB >= 0 && usedMB + addedMB <= limitMB;
}
export function isAllowedDoubtFile(sizeBytes: number, maxMB: number) {
  return sizeBytes >= 0 && sizeBytes <= maxMB * 1e6;
}
export function canCommentOnAnnouncement(role: Role, announcementRole: 'admin' | 'teacher') {
  return (role === 'teacher' && announcementRole === 'admin') || (role === 'student' && announcementRole === 'teacher');
}
export function matchesStorageSize(sizeMB: number, comparison: 'all' | 'less' | 'more', threshold: number) {
  return comparison === 'all' || (comparison === 'less' ? sizeMB < threshold : sizeMB > threshold);
}
