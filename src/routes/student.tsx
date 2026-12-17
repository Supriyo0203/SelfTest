import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthGate } from "@/components/selftest/AuthGate";
import { useState } from "react";
import { BadgeCheck, Clock, Plus, FileText, Lock, Camera, Play, Target } from "lucide-react";
import { AppHeader, IdChip, Section } from "@/components/selftest/AppHeader";
import { NoteReader } from "@/components/selftest/NoteReader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { currentStudent, exams, performance, weakTopics, canJoinExam, canViewPaper, type Material } from "@/lib/mock-data";
import { useCommunity } from "@/lib/community-store";
import { AnnouncementBoard, StudentDoubts, useDoubtExpiry } from "@/components/selftest/Community";
import { toast } from "sonner";
import { QuizMaker } from "@/components/selftest/QuizMaker";

export const Route = createFileRoute("/student")({
  head: () => ({ meta: [
    { title: "Student Dashboard — SelfTest" },
    { name: "description", content: "Your classroom notes, scheduled exams and weak-topic radar." },
    { property: "og:title", content: "Student Dashboard — SelfTest" },
    { property: "og:description", content: "Read protected notes and take safe-mode exams." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <AuthGate role="student"><Student /></AuthGate>,
});

const typeLabel = { MOCK: "Mock Test", QUIZ: "Quiz", PIQ: "PIQ" } as const;

function Student() {
  const [open, setOpen] = useState<Material | null>(null);
  const [teachers, setTeachers] = useState(currentStudent.teachers);
  const approved = teachers.filter((t) => t.status === "approved");
  const { notes: materials, attempts } = useCommunity();
  useDoubtExpiry();
  const now = new Date();

  return (
    <div className="min-h-screen">
      <AppHeader right={<><span className="hidden text-sm sm:inline">{currentStudent.name}</span><IdChip id={currentStudent.id} /></>} />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-center gap-3">
          {teachers.map((t) => t.status === "approved"
            ? <Badge key={t.id} variant="success" className="py-1"><BadgeCheck className="mr-1 h-3.5 w-3.5" />Verified by {t.name} · {t.subject}</Badge>
            : <Badge key={t.id} variant="warning" className="py-1"><Clock className="mr-1 h-3.5 w-3.5" />Awaiting {t.id}</Badge>)}
          <EnrollDialog onAdd={(id) => setTeachers((t) => [...t, { id, name: id, subject: "—", status: "pending" }])} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Section title="Scheduled & practice exams">
            <div className="space-y-3">
              {exams.map((e) => {
                const join = canJoinExam(e, now);
                const done = attempts.some((a) => a.examId === e.id && a.student === currentStudent.id);
                return (
                  <div key={e.id} className="rounded-xl border p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="soft">{typeLabel[e.type]}</Badge>
                      {e.camera && <Badge variant="warning"><Camera className="mr-1 h-3 w-3" />Camera required</Badge>}
                      {e.selfPractice && <Badge variant="success">Self-practice</Badge>}
                    </div>
                    <div className="mt-2 font-semibold">{e.title}</div>
                    <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted-foreground">
                      <span>{new Date(e.scheduledAt).toLocaleString()}</span><span>{e.duration} min</span><span>{e.questions.length} questions</span>
                      <span>+{e.marks} / −{e.negative} per question</span>
                    </div>
                    <div className="mt-3">
                      {done ? (canViewPaper(e, now)
                          ? <Button asChild variant="outline" size="sm"><Link to="/exam/$examId" params={{ examId: e.id }}><FileText className="h-4 w-4" />View paper & answers</Link></Button>
                          : <Button size="sm" variant="outline" disabled><Lock className="h-4 w-4" />Paper viewing time ended</Button>)
                        : join === "open"
                        ? <Button asChild variant="hero" size="sm"><Link to="/exam/$examId" params={{ examId: e.id }}><Play className="h-4 w-4" />Start Safe-Mode exam</Link></Button>
                        : <Button size="sm" variant="outline" disabled><Lock className="h-4 w-4" />{join === "closed" ? "Joining time is over" : "Opens at scheduled time"}</Button>}
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>

          <div className="space-y-6">
            <Section title="Performance radar">
              <div className="space-y-3">
                {performance.map((p) => (
                  <div key={p.label}><div className="mb-1 flex justify-between text-sm"><span>{p.label}</span><span className="font-mono font-semibold">{p.value}%</span></div><Progress value={p.value} /></div>
                ))}
              </div>
              <div className="mt-5 rounded-xl bg-warning-soft p-3">
                <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-warning-foreground"><Target className="h-4 w-4" />Focus next</div>
                {weakTopics.map((w) => <div key={w.topic} className="flex justify-between text-sm"><span>{w.topic}</span><span className="font-mono">{w.accuracy}%</span></div>)}
              </div>
            </Section>
          </div>
        </div>

        <QuizMaker teacherTopics={Array.from(new Set(materials.filter((m) => m.available && m.topic).map((m) => m.topic!)))} />

        <Section title="Classroom notes" desc={approved.length ? `Shared by ${approved.map((t) => t.name).join(", ")}` : "Notes appear once a teacher approves you."}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {materials.filter((m) => m.available).map((m) => (
              <button key={m.id} onClick={() => setOpen(m)} className="rounded-xl border p-4 text-left transition hover:border-primary hover:shadow-card">
                <FileText className="h-5 w-5 text-primary" />
                <div className="mt-2 font-medium">{m.title}</div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {m.antiScreenshot && <Badge variant="success">Protected</Badge>}
                  {m.download && <Badge variant="outline">Download</Badge>}
                  {m.share && <Badge variant="outline">Share</Badge>}
                </div>
              </button>
            ))}
          </div>
        </Section>
        <div className="grid gap-6 lg:grid-cols-2">
          <AnnouncementBoard me={{ id: currentStudent.id, name: currentStudent.name, role: "student" }} canPost={false} teacherIds={approved.map((t) => t.id)} desc="Updates from your teachers. You can comment." />
          <StudentDoubts me={{ id: currentStudent.id, name: currentStudent.name, role: "student" }} teachers={approved} />
        </div>
      </main>
      <NoteReader note={open} studentId={currentStudent.id} onClose={() => setOpen(null)} />
    </div>
  );
}

function EnrollDialog({ onAdd }: { onAdd: (id: string) => void }) {
  const [v, setV] = useState(""); const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline"><Plus className="h-4 w-4" />Enroll with another teacher</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Join another teacher's classroom</DialogTitle></DialogHeader>
        <Input className="font-mono uppercase" placeholder="TCH-XXXX" value={v} onChange={(e) => setV(e.target.value)} />
        <DialogFooter><Button onClick={() => {
          const id = v.trim().toUpperCase();
          if (!/^TCH-\d{4}$/.test(id)) { toast.error("Enter a valid ID like TCH-1012"); return; }
          onAdd(id); setOpen(false); setV(""); toast.success(`Request sent to ${id}`);
        }}>Send request</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
