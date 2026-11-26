import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, Check, X, UploadCloud, FileText, Sparkles, Plus, Trophy, ShieldAlert, Camera, CalendarClock } from "lucide-react";
import { AppHeader, IdChip, Section } from "@/components/selftest/AppHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { currentTeacher, verificationQueue, materials as seedMaterials, exams, leaderboard, violations, type Material } from "@/lib/mock-data";
import { toast } from "sonner";

export const Route = createFileRoute("/teacher")({
  head: () => ({ meta: [
    { title: "Teacher Dashboard — SelfTest" },
    { name: "description", content: "Verify students, manage protected notes and schedule safe-mode exams." },
    { property: "og:title", content: "Teacher Dashboard — SelfTest" },
    { property: "og:description", content: "Your verified classroom, study vault and exam hub." },
  ] }),
  component: Teacher,
});

const typeLabel = { MOCK: "Mock Test", QUIZ: "Quiz", PIQ: "PIQ" } as const;
const perms: { key: keyof Pick<Material, "available" | "download" | "share" | "antiScreenshot">; label: string }[] = [
  { key: "available", label: "Available" }, { key: "download", label: "Allow Download" },
  { key: "share", label: "Allow Share" }, { key: "antiScreenshot", label: "Anti-Screenshot" },
];

function Teacher() {
  const [queue, setQueue] = useState(verificationQueue);
  const [notes, setNotes] = useState(seedMaterials);
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(`Join my SelfTest classroom with Teacher ID ${currentTeacher.id}`);
    setCopied(true); toast.success("Invite copied"); setTimeout(() => setCopied(false), 1500);
  };
  const decide = (id: string, ok: boolean) => { setQueue((q) => q.filter((s) => s.id !== id)); toast[ok ? "success" : "info"](`${id} ${ok ? "approved" : "rejected"}`); };
  const toggle = (id: string, key: (typeof perms)[number]["key"]) => setNotes((n) => n.map((m) => m.id === id ? { ...m, [key]: !m[key] } : m));

  return (
    <div className="min-h-screen">
      <AppHeader right={<span className="text-sm text-muted-foreground">{currentTeacher.name}</span>} />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink p-6 text-ink-foreground">
          <div>
            <p className="text-sm opacity-70">Your Teacher ID · {currentTeacher.subject}</p>
            <p className="font-mono text-3xl font-semibold tracking-wider">{currentTeacher.id}</p>
          </div>
          <Button variant="hero" onClick={copy}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}Copy & invite link</Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <Section title="Student verification queue" desc="Approve students before they can see anything.">
            <div className="space-y-2">
              {queue.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-xl border p-3">
                  <div className="flex-1"><div className="font-medium">{s.name}</div><div className="flex items-center gap-2 text-xs text-muted-foreground"><IdChip id={s.id} />{s.requested}</div></div>
                  <Button size="sm" variant="success" onClick={() => decide(s.id, true)}><Check className="h-4 w-4" />Approve</Button>
                  <Button size="sm" variant="softDanger" aria-label="Reject" onClick={() => decide(s.id, false)}><X className="h-4 w-4" /></Button>
                </div>
              ))}
              {queue.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">All caught up — no pending requests.</p>}
            </div>
          </Section>

          <Section title="Study vault & permissions" desc="Control exactly what students can do with each note.">
            <label className="mb-4 flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed p-5 text-center text-sm text-muted-foreground transition hover:border-primary hover:bg-accent">
              <UploadCloud className="h-6 w-6 text-primary" />Drop a PDF or click to upload
              <input type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setNotes((n) => [{ id: crypto.randomUUID(), title: f.name, subject: currentTeacher.subject, size: `${(f.size / 1e6).toFixed(1)} MB`, available: false, download: false, share: false, antiScreenshot: true, content: "Uploaded note." }, ...n]); toast.success("Uploaded — hidden from students until you mark it Available"); } }} />
            </label>
            <div className="space-y-3">
              {notes.map((m) => (
                <div key={m.id} className="rounded-xl border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    <span className="flex-1 font-medium">{m.title}</span>
                    <span className="font-mono text-xs text-muted-foreground">{m.size}</span>
                    <Button size="sm" variant="outline" onClick={() => toast.success(`Drafted 10 MCQs from "${m.title}"`, { description: "Open Create New Exam to review them." })}><Sparkles className="h-3.5 w-3.5 text-primary" />Generate quiz with AI</Button>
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

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Section title="Exam & mock interview hub" action={<div className="flex gap-2"><ViolationLog /><CreateExam /></div>}>
            <div className="space-y-2">
              {exams.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
                  <Badge variant="soft">{typeLabel[e.type]}</Badge>
                  <div className="flex-1 min-w-40"><div className="font-medium">{e.title}</div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground"><CalendarClock className="h-3 w-3" />{new Date(e.scheduledAt).toLocaleString()} · {e.duration} min · +{e.marks}/−{e.negative}</div></div>
                  {e.camera ? <Badge variant="warning"><Camera className="mr-1 h-3 w-3" />Proctored</Badge> : <Badge variant="success">Self-practice</Badge>}
                </div>
              ))}
            </div>
          </Section>
          <Section title="Leaderboard" desc="Latest mock test">
            <ol className="space-y-2">
              {leaderboard.map((s, i) => (
                <li key={s.id} className="flex items-center gap-3 rounded-xl border p-3">
                  <span className={`grid h-7 w-7 place-items-center rounded-full font-mono text-xs font-semibold ${i === 0 ? "bg-warning text-warning-foreground" : "bg-muted"}`}>{i === 0 ? <Trophy className="h-3.5 w-3.5" /> : i + 1}</span>
                  <span className="flex-1 font-medium">{s.name} <IdChip id={s.id} /></span>
                  <span className="font-mono font-semibold">{s.score}%</span>
                </li>
              ))}
            </ol>
          </Section>
        </div>
      </main>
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

function CreateExam() {
  const [open, setOpen] = useState(false);
  const [proctored, setProctored] = useState(true);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus className="h-4 w-4" />Create new exam</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Create new exam</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div className="space-y-1.5"><Label>Title</Label><Input placeholder="Thermodynamics Quiz" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Type</Label>
              <Select defaultValue="QUIZ"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="MOCK">Mock Test</SelectItem><SelectItem value="QUIZ">Quiz</SelectItem><SelectItem value="PIQ">PIQ</SelectItem></SelectContent></Select></div>
            <div className="space-y-1.5"><Label>Duration (min)</Label><Input type="number" defaultValue={30} /></div>
            <div className="space-y-1.5"><Label>Marks per correct</Label><Input type="number" defaultValue={4} /></div>
            <div className="space-y-1.5"><Label>Negative marks</Label><Input type="number" defaultValue={1} step={0.25} /></div>
          </div>
          <div className="space-y-1.5"><Label>Schedule</Label><Input type="datetime-local" /></div>
          <label className="flex items-center justify-between rounded-lg bg-muted p-3 text-sm">
            <span><span className="font-medium">{proctored ? "Proctored mode" : "Self-practice mode"}</span><br /><span className="text-xs text-muted-foreground">{proctored ? "Camera required, fullscreen locked" : "No camera, start any time"}</span></span>
            <Switch checked={proctored} onCheckedChange={setProctored} />
          </label>
        </div>
        <DialogFooter><Button onClick={() => { setOpen(false); toast.success("Exam scheduled"); }}>Save & add questions</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
