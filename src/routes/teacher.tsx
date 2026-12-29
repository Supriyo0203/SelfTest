import { createFileRoute } from "@tanstack/react-router";
import { AuthGate } from "@/components/selftest/AuthGate";
import { useEffect, useState } from "react";
import { Copy, Check, X, FileText, Trophy, ShieldAlert, Camera, CalendarClock, Trash2, Eye, Play, Clock3 } from "lucide-react";
import { AppHeader, IdChip, Section } from "@/components/selftest/AppHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { exams, leaderboard, violations, updateExam, type Material } from "@/lib/mock-data";
import { deleteStorageItem, refreshExams } from "@/lib/community-store";
import { AnnouncementBoard, TeacherDoubts, useDoubtExpiry } from "@/components/selftest/Community";
import { toast } from "sonner";
import { UploadNoteDialog, ExamBuilder, LiveMonitor } from "@/components/selftest/TeacherTools";
import { FolderOpen, FolderPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/teacher")({
  head: () => ({ meta: [
    { title: "Teacher Dashboard — SelfTest" },
    { name: "description", content: "Verify students, manage protected notes and schedule safe-mode exams." },
    { property: "og:title", content: "Teacher Dashboard — SelfTest" },
    { property: "og:description", content: "Your verified classroom, study vault and exam hub." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <AuthGate role="teacher"><Teacher /></AuthGate>,
});

const typeLabel = { MOCK: "Mock Test", QUIZ: "Quiz", PIQ: "PIQ" } as const;
type VaultMaterial = Material & { storagePath: string; mimeType: string | null; sizeBytes: number };
const perms: { key: keyof Pick<Material, "available" | "download" | "share" | "antiScreenshot">; label: string }[] = [
  { key: "available", label: "Available" }, { key: "download", label: "Allow Download" },
  { key: "share", label: "Allow Share" }, { key: "antiScreenshot", label: "Anti-Screenshot" },
];

function Teacher() {
  const [identity, setIdentity] = useState({ id: "TCH-...", name: "Loading teacher...", subject: "Subject" });
  const [queue, setQueue] = useState<Array<{ id: string; studentId: string; name: string; email: string; phone_number: string; class_name: string; section: string; requested: string }>>([]);
  const [enrolled, setEnrolled] = useState<Array<{ id: string; studentId: string; name: string; email: string; phone_number: string; class_name: string; section: string; requested: string }>>([]);
  const [queueLoading, setQueueLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const loadTeacher = async () => {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData.user;
      if (!user || !active) return;
      const metadata = user.user_metadata ?? {};
      // Get the canonical Teacher ID from the database. This creates the
      // teacher row for an approved teacher if an older account is missing it.
      const { data: teacherRows, error: teacherIdentityError } = await (supabase as any)
        .rpc("get_or_create_my_teacher_identity");
      if (!active) return;
      if (teacherIdentityError || !teacherRows?.[0]?.employee_id) {
        toast.error(teacherIdentityError?.message || "Unable to load your Teacher ID.");
        setQueueLoading(false);
        return;
      }
      const teacherRow = teacherRows[0];
      const teacherId = String(teacherRow.employee_id).trim().toUpperCase();
      setIdentity({ id: teacherId, name: metadata.full_name || user.email || "Teacher", subject: teacherRow.subject || metadata.subject || "Subject not provided" });
      const { data: requests, error } = await (supabase as any).from("student_requests").select("id, student_user_id, full_name, email, phone_number, class_name, section, status, created_at").eq("teacher_id", teacherId).in("status", ["pending", "approved"]).order("created_at", { ascending: true });
      if (!active) return;
      if (error) toast.error("Unable to load classroom students: " + error.message);
      const mapped = (requests || []).map((request: any) => ({ id: request.id, studentId: request.student_user_id, name: request.full_name, email: request.email, phone_number: request.phone_number ? String(request.phone_number) : "", class_name: request.class_name, section: request.section, requested: new Date(request.created_at).toLocaleString() }));
      setQueue(mapped.filter((request: any) => (requests || []).find((row: any) => row.id === request.id)?.status === "pending"));
      setEnrolled(mapped.filter((request: any) => (requests || []).find((row: any) => row.id === request.id)?.status === "approved"));
      setQueueLoading(false);
    };
    void loadTeacher();
    return () => { active = false; };
  }, []);
  const currentTeacher = identity;
  const [notes, setNotes] = useState<VaultMaterial[]>([]);
  const [vaultLoading, setVaultLoading] = useState(false);
  const loadVault = async () => {
    if (!identity.id || identity.id === "TCH-...") return;
    setVaultLoading(true);
    const { data, error } = await (supabase as any).from("classroom_materials")
      .select("id,title,topic,folder,storage_path,mime_type,size_bytes,available,allow_download,allow_share,anti_screenshot")
      .eq("teacher_id", identity.id).order("created_at", { ascending: false });
    if (error) toast.error("Unable to load Study Vault: " + error.message);
    else {
      const rows = data || [];
      setFolders(Array.from(new Set(["General", ...rows.map((row: any) => String(row.folder || "General"))])));
      setNotes(rows.map((row: any) => ({
      id: row.id, title: row.title, subject: identity.subject, topic: row.topic, folder: row.folder,
      size: `${(Number(row.size_bytes || 0) / 1048576).toFixed(2)} MB`,
      available: !!row.available, download: !!row.allow_download, share: !!row.allow_share,
      antiScreenshot: !!row.anti_screenshot, content: "", storagePath: row.storage_path,
      mimeType: row.mime_type, sizeBytes: Number(row.size_bytes || 0),
      })));
    }
    setVaultLoading(false);
  };
  useEffect(() => { void loadVault(); }, [identity.id]);
  useDoubtExpiry();
  const [copied, setCopied] = useState(false);
  const [person, setPerson] = useState<{ id: string; studentId: string; name: string; email: string; phone_number: string; class_name: string; section: string; requested: string } | null>(null);
  const [folders, setFolders] = useState<string[]>(["General"]);
  const [folder, setFolder] = useState("all");
  const refresh = refreshExams;
  const addFolder = (f: string) => setFolders((x) => x.includes(f) ? x : [...x, f]);
  const shown = notes.filter((m) => folder === "all" || (m.folder ?? "General") === folder);
  const topics = Array.from(new Set(notes.map((m) => m.topic).filter(Boolean))) as string[];

  const copy = () => {
    navigator.clipboard?.writeText(`Join my SelfTest classroom with Teacher ID ${currentTeacher.id}`);
    setCopied(true); toast.success("Invite copied"); setTimeout(() => setCopied(false), 1500);
  };
  const decide = async (id: string, ok: boolean) => {
    try {
      const { error } = await (supabase as any).rpc(ok ? "approve_student_request" : "reject_student_request", { p_request_id: id });
      if (error) throw error;
      const approvedStudent = queue.find((student) => student.id === id);
      setQueue((q) => q.filter((s) => s.id !== id));
      if (ok && approvedStudent) setEnrolled((students) => students.some((student) => student.id === id) ? students : [...students, approvedStudent]);
      toast[ok ? "success" : "info"](ok ? "Student approved and added to your classroom." : "Student request rejected.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to update this student request."); }
  };
  const uploadVaultNote = async (file: File, topic: string, selectedFolder: string) => {
    if (file.size > 50 * 1024 * 1024) { toast.error("File size must be 50 MB or less."); return false; }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${currentTeacher.id}/${crypto.randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage.from("classroom-notes").upload(storagePath, file, { upsert: false, contentType: file.type || "application/octet-stream" });
    if (uploadError) { toast.error("Upload failed: " + uploadError.message); return false; }
    const { error: insertError } = await (supabase as any).from("classroom_materials").insert({
      teacher_id: currentTeacher.id, title: file.name, topic, folder: selectedFolder,
      storage_path: storagePath, mime_type: file.type || null, size_bytes: file.size,
      available: false, allow_download: false, allow_share: false, anti_screenshot: true,
    });
    if (insertError) {
      await supabase.storage.from("classroom-notes").remove([storagePath]);
      toast.error("Could not save note details: " + insertError.message); return false;
    }
    addFolder(selectedFolder); setFolder(selectedFolder); await loadVault();
    toast.success(`Uploaded to ${selectedFolder} — hidden from students until marked Available.`);
    return true;
  };
  const toggle = async (id: string, key: (typeof perms)[number]["key"]) => {
    const row = notes.find((item) => item.id === id);
    if (!row) return;
    const column = key === "available" ? "available" : key === "download" ? "allow_download" : key === "share" ? "allow_share" : "anti_screenshot";
    const value = !row[key];
    const { error } = await (supabase as any).from("classroom_materials").update({ [column]: value }).eq("id", id).eq("teacher_id", currentTeacher.id);
    if (error) { toast.error("Unable to update permission: " + error.message); return; }
    setNotes((items) => items.map((item) => item.id === id ? { ...item, [key]: value } : item));
  };
  const removeVaultNote = async (item: VaultMaterial) => {
    const { error } = await (supabase as any).from("classroom_materials").delete().eq("id", item.id).eq("teacher_id", currentTeacher.id);
    if (error) { toast.error("Unable to delete note: " + error.message); return; }
    const { error: storageError } = await supabase.storage.from("classroom-notes").remove([item.storagePath]);
    if (storageError) toast.error("Note record deleted, but its stored file could not be removed: " + storageError.message);
    setNotes((items) => items.filter((note) => note.id !== item.id));
    toast.success(`Deleted ${item.title}`);
  };

  return (
    <div className="min-h-screen">
      <AppHeader right={<span className="text-sm text-muted-foreground">{currentTeacher.name}</span>} />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink p-6 text-ink-foreground">
          <div>
            <p className="text-sm opacity-90">Your Teacher ID · {currentTeacher.subject}</p>
            <p className="font-mono text-3xl font-semibold tracking-wider">{currentTeacher.id}</p>
          </div>
          <Button variant="hero" onClick={copy}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}Copy & invite link</Button>
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border-2 bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">Students in your classroom</p>
            <p className="mt-2 text-3xl font-bold tracking-tight">{enrolled.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">Approved student accounts</p>
          </div>
          <div className="rounded-2xl border-2 bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">Pending requests</p>
            <p className="mt-2 text-3xl font-bold tracking-tight">{queue.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">Waiting for your approval</p>
          </div>
          <div className="rounded-2xl border-2 bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">Classroom subject</p>
            <p className="mt-2 text-2xl font-bold tracking-tight">{currentTeacher.subject}</p>
            <p className="mt-1 text-xs text-muted-foreground">Your SelfTest classroom</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <Section title="Student join requests" desc="Review students requesting to join your classroom.">
            <div className="space-y-2">
              {queueLoading && <p className="py-4 text-center text-sm text-muted-foreground">Loading student requests...</p>}
              {queue.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-2xl border-2 p-3 transition hover:border-primary">
                  <div className="min-w-0 flex-1"><p className="font-medium">{s.name}</p><p className="text-xs text-muted-foreground">{s.email} · Phone {s.phone_number || "—"} · Class {s.class_name}-{s.section}</p><div className="text-xs text-muted-foreground">{s.requested}</div></div>
                  <Button size="sm" variant="ghost" aria-label={`View ${s.name} details`} onClick={() => setPerson(s)}><Eye className="h-4 w-4" /></Button>
                  <Button size="sm" variant="success" onClick={() => decide(s.id, true)}><Check className="h-4 w-4" />Approve</Button>
                  <Button size="sm" variant="softDanger" aria-label="Reject" onClick={() => decide(s.id, false)}><X className="h-4 w-4" /></Button>
                </div>
              ))}
              {!queueLoading && queue.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No pending student join requests.</p>}
            </div>
          </Section>

          <Section title="Study vault & permissions" desc="Control exactly what students can do with each note.">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <UploadNoteDialog folders={folders} onNewFolder={addFolder} onUpload={uploadVaultNote} />
              <Button size="sm" variant="outline" onClick={() => { const f = prompt("New folder name")?.trim(); if (f) { addFolder(f); setFolder(f); } }}><FolderPlus className="h-4 w-4" />New folder</Button>
            </div>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {["all", ...folders].map((f) => (
                <button key={f} onClick={() => setFolder(f)} className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs ${folder === f ? "border-primary bg-secondary font-semibold text-primary" : "text-muted-foreground"}`}>
                  <FolderOpen className="h-3 w-3" />{f === "all" ? "All notes" : f} <span className="font-mono">({f === "all" ? notes.length : notes.filter((m) => (m.folder ?? "General") === f).length})</span>
                </button>
              ))}
            </div>
            <div className="space-y-3">
              {vaultLoading && <p className="py-3 text-center text-sm text-muted-foreground">Loading Study Vault...</p>}
              {!vaultLoading && shown.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">This folder is empty.</p>}
              {shown.map((m) => (
                <div key={m.id} className="rounded-2xl border-2 bg-muted/40 p-3 transition hover:border-primary">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    <span className="flex-1 font-medium">{m.title}{m.topic && <span className="ml-2 text-xs font-normal text-muted-foreground">· {m.topic}</span>}</span>
                    <span className="font-mono text-xs text-muted-foreground">{m.size}</span>
                    <Button size="sm" variant="ghost" aria-label={`Delete ${m.title}`} onClick={() => { if (confirm(`Delete "${m.title}"?`)) void removeVaultNote(m as VaultMaterial); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {perms.map((p) => (
                      <label key={p.key} className="flex items-center justify-between gap-2 rounded-lg bg-muted px-2.5 py-1.5 text-xs">
                        {p.label}<Switch checked={m[p.key]} onCheckedChange={() => toggle(m.id, p.key)} />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        </div>

        <Section title={`My classroom · ${enrolled.length} students`} desc="Students who have been approved to join your classroom.">
          {queueLoading ? (
            <p className="py-5 text-center text-sm text-muted-foreground">Loading your classroom...</p>
          ) : enrolled.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No students have joined your classroom yet. Approve a join request to add your first student.</p>
          ) : (
            <div className="space-y-2">
              {enrolled.map((student) => (
                <div
                  key={student.id}
                  className="flex w-full min-w-0 flex-col gap-3 rounded-xl border-2 bg-card p-3 sm:p-4 lg:flex-row lg:items-center lg:gap-4"
                >
                  <div className="flex w-full min-w-0 items-center gap-3 lg:flex-1">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                      {student.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-semibold leading-snug">{student.name}</p>
                      <p className="break-all text-xs text-muted-foreground">{student.email}</p>
                    </div>
                    <Badge variant="success" className="shrink-0">Joined</Badge>
                  </div>
                  <div className="grid w-full min-w-0 grid-cols-2 gap-x-3 gap-y-2 border-t pt-3 text-xs sm:grid-cols-4 lg:w-[min(100%,340px)] lg:grid-cols-2 lg:shrink-0">
                    <div className="col-span-2 min-w-0">
                      <p className="break-all font-mono font-semibold">STU-{student.studentId.replace(/-/g, "").slice(0, 8).toUpperCase()}</p>
                    </div>
                    <p className="min-w-0 break-words text-muted-foreground">Phone: {student.phone_number || "—"}</p>
                    <p className="min-w-0 break-words text-muted-foreground">Class: {student.class_name || "—"}</p>
                    <p className="col-span-2 min-w-0 break-words text-muted-foreground">Section: {student.section || "—"}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Section title="Exam & mock interview hub" action={<div className="flex flex-wrap gap-2"><LiveMonitor examTitle={exams.find((e) => e.camera)?.title ?? "Proctored exam"} /><ViolationLog /><ExamBuilder topics={topics} onCreated={refresh} /></div>}>
            <div className="space-y-2">
              {exams.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-2xl border-2 p-3 transition hover:border-primary">
                  <Badge variant="soft">{typeLabel[e.type]}</Badge>
                  <div className="flex-1 min-w-40"><div className="font-medium">{e.title}</div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground"><CalendarClock className="h-3 w-3" />{new Date(e.scheduledAt).toLocaleString()} · {e.duration} min · +{e.marks}/−{e.negative}</div></div>
                  {e.camera ? <Badge variant="warning"><Camera className="mr-1 h-3 w-3" />Proctored</Badge> : <Badge variant="success">Self-practice</Badge>}
                  <div className="flex w-full flex-wrap items-center gap-x-3 text-xs text-muted-foreground"><span className="flex items-center gap-1"><Clock3 className="h-3 w-3" />Join until +{e.joinWindow ?? e.duration} min</span><span>Paper visible {e.reviewDays ?? "∞"} days after</span></div>
                  <div className="ml-auto flex gap-1">
                    {new Date(e.scheduledAt) > new Date() && <Button size="sm" variant="outline" onClick={() => { if (confirm(`Start "${e.title}" now instead of the scheduled time?`)) { updateExam(e.id, { scheduledAt: new Date().toISOString() }); refresh(); toast.success("Exam started now"); } }}><Play className="h-3.5 w-3.5" />Start now</Button>}
                    <ExamBuilder key={`edit-${e.id}`} topics={topics} initial={e} mode="edit" onCreated={refresh} />
                    <ExamBuilder key={`reuse-${e.id}`} topics={topics} initial={e} mode="reuse" onCreated={refresh} />
                    <Button size="sm" variant="ghost" aria-label="Delete exam" title="Delete exam" onClick={() => { if (confirm(`Delete "${e.title}" and its results?`)) { deleteStorageItem(`exam:${e.id}`); toast("Exam deleted"); } }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </div>
              ))}
            </div>
          </Section>
          <Section title="Leaderboard" desc="Latest mock test">
            <ol className="space-y-2">
              {leaderboard.map((s, i) => (
                <li key={s.id} className="flex items-center gap-3 rounded-2xl border-2 p-3 transition hover:border-primary">
                  <span className={`grid h-7 w-7 place-items-center rounded-full font-mono text-xs font-semibold ${i === 0 ? "bg-warning text-warning-foreground" : "bg-muted"}`}>{i === 0 ? <Trophy className="h-3.5 w-3.5" /> : i + 1}</span>
                  <span className="flex-1 font-medium">{s.name} <IdChip id={s.id} /></span>
                  <span className="font-mono font-semibold">{s.score}%</span>
                </li>
              ))}
            </ol>
          </Section>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <AnnouncementBoard me={{ id: currentTeacher.id, name: currentTeacher.name, role: "teacher" }} canPost desc="Your posts go to your students. You can comment on admin announcements." />
          <TeacherDoubts teacherId={currentTeacher.id} />
        </div>
      </main>
      <Dialog open={!!person} onOpenChange={(open) => !open && setPerson(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{person?.name || "Student details"}</DialogTitle></DialogHeader>
          {person && <dl className="grid grid-cols-[110px_1fr] gap-y-3 text-sm">
            <dt className="text-muted-foreground">Student ID</dt><dd className="break-all">{person.studentId}</dd>
            <dt className="text-muted-foreground">Request ID</dt><dd className="break-all">{person.id}</dd>
            <dt className="text-muted-foreground">Email</dt><dd className="break-all">{person.email || "—"}</dd>
            <dt className="text-muted-foreground">Phone</dt><dd>{person.phone_number || "—"}</dd>
            <dt className="text-muted-foreground">Class</dt><dd>{person.class_name || "—"}</dd>
            <dt className="text-muted-foreground">Section</dt><dd>{person.section || "—"}</dd>
            <dt className="text-muted-foreground">Requested</dt><dd>{person.requested}</dd>
          </dl>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ViolationLog() {
  return (
    <Dialog>
      <DialogTrigger asChild><Button size="sm" variant="softDanger"><ShieldAlert className="h-4 w-4" />Integrity log ({violations.length})</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Integrity violation log</DialogTitle></DialogHeader>
        <div className="space-y-2">
          {violations.map((v, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg border p-3 text-sm">
              <IdChip id={v.student} /><div className="flex-1"><div className="font-medium">{v.type}</div><div className="text-xs text-muted-foreground">{v.exam}</div></div>
              <span className="font-mono text-xs text-muted-foreground">{v.at}</span>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
