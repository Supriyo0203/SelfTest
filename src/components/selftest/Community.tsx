import { useState, type ReactNode } from "react";
import { Megaphone, MessageCircle, Send, Paperclip, Trash2, Mail, Bell, HardDrive, FileText, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Section, IdChip } from "@/components/selftest/AppHeader";
import { useCommunity, postAnnouncement, addComment, askDoubt, replyDoubt, deleteDoubt, doubtStatus, setDoubtMax, setStorageLimit, type Announcement } from "@/lib/community-store";
import { people, storageItems as seedStorage, DOUBT_LIFETIME_DAYS, type Attachment } from "@/lib/mock-data";
import { toast } from "sonner";

type Me = { id: string; name: string; role: "admin" | "teacher" | "student" };
const ago = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export function AnnouncementBoard({ me, canPost, canComment, desc }: { me: Me; canPost: boolean; canComment: (a: Announcement) => boolean; desc: string }) {
  const { announcements } = useCommunity();
  const [text, setText] = useState("");
  const [reply, setReply] = useState<Record<string, string>>({});
  const post = () => {
    if (!text.trim() || me.role === "student") return;
    const n = postAnnouncement({ by: me.id, name: me.name, role: me.role, text: text.trim() });
    setText("");
    toast.success("Announcement posted", { description: me.role === "teacher" ? `Email sent to ${n} students (demo)` : `Notification sent to ${n} teachers (demo)` });
  };
  return (
    <Section title="Announcements" desc={desc}>
      {canPost && (
        <div className="mb-4 space-y-2">
          <Textarea placeholder="Write an announcement…" value={text} onChange={(e) => setText(e.target.value)} />
          <Button size="sm" onClick={post}><Megaphone className="h-4 w-4" />Post announcement</Button>
        </div>
      )}
      <div className="space-y-3">
        {announcements.map((a) => (
          <div key={a.id} className="rounded-xl border p-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant={a.role === "admin" ? "warning" : "soft"} className="capitalize">{a.role}</Badge>
              <span className="font-medium text-foreground">{a.name}</span><span>{ago(a.at)}</span>
            </div>
            <p className="mt-2 text-sm">{a.text}</p>
            {a.comments.length > 0 && (
              <div className="mt-2 space-y-1 border-l-2 pl-3">
                {a.comments.map((c, i) => <p key={i} className="text-xs"><span className="font-semibold">{c.name}:</span> {c.text}</p>)}
              </div>
            )}
            {canComment(a) && (
              <div className="mt-2 flex gap-2">
                <Input className="h-8 text-xs" placeholder="Write a comment…" value={reply[a.id] ?? ""} onChange={(e) => setReply({ ...reply, [a.id]: e.target.value })} />
                <Button size="sm" variant="outline" aria-label="Send comment" onClick={() => { const t = reply[a.id]?.trim(); if (!t) return; addComment(a.id, { by: me.id, name: me.name, text: t }); setReply({ ...reply, [a.id]: "" }); }}><MessageCircle className="h-4 w-4" /></Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}

function FileChip({ f }: { f: Attachment }) {
  return (
    <a href={f.url || undefined} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs">
      {f.kind === "image" ? <ImageIcon className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}{f.name} · {f.sizeMB.toFixed(1)} MB
    </a>
  );
}

function DeleteTimer({ createdAt }: { createdAt: string }) {
  const s = doubtStatus({ createdAt } as never);
  return <span className="text-xs text-muted-foreground">Auto-deletes in {s.hoursLeft} h{s.reminderSent && <span className="ml-1 inline-flex items-center gap-0.5 text-warning-foreground"><Mail className="h-3 w-3" />reminder emailed</span>}</span>;
}

export function StudentDoubts({ me, teachers }: { me: Me; teachers: { id: string; name: string }[] }) {
  const { doubts, doubtMaxMB } = useCommunity();
  const [teacher, setTeacher] = useState(teachers[0]?.id ?? "");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const send = () => {
    if (!text.trim() && !file) { toast.error("Write your doubt or attach a file"); return; }
    if (file && file.size / 1e6 > doubtMaxMB) { toast.error(`File is too big — max ${doubtMaxMB} MB`); return; }
    askDoubt({ student: me.id, studentName: me.name, teacher, text: text.trim(),
      ...(file ? { file: { name: file.name, url: URL.createObjectURL(file), kind: file.type.startsWith("image/") ? "image" as const : "document" as const, sizeMB: file.size / 1e6 } } : {}) });
    setText(""); setFile(null); toast.success("Doubt sent to your teacher");
  };
  const mine = doubts.filter((d) => d.student === me.id);
  return (
    <Section title="Doubt solving" desc={`Ask your teacher. Photos or documents up to ${doubtMaxMB} MB. Doubts delete themselves after ${DOUBT_LIFETIME_DAYS} days — you get an email reminder a day before.`}>
      <div className="space-y-2">
        <Select value={teacher} onValueChange={setTeacher}><SelectTrigger className="w-full sm:w-64"><SelectValue placeholder="Choose teacher" /></SelectTrigger>
          <SelectContent>{teachers.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent></Select>
        <Textarea placeholder="Type your doubt…" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs"><Paperclip className="h-3.5 w-3.5" />{file ? file.name : "Attach photo / document"}
            <input type="file" accept="image/*,.pdf,.doc,.docx" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
          <Button size="sm" onClick={send}><Send className="h-4 w-4" />Send doubt</Button>
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {mine.map((d) => (
          <div key={d.id} className="rounded-xl border p-3 text-sm">
            <p>{d.text}</p>{d.file && <FileChip f={d.file} />}
            {d.reply ? <p className="mt-2 rounded-lg bg-success-soft p-2 text-xs"><b>Teacher:</b> {d.reply}</p> : <p className="mt-2 text-xs text-muted-foreground">Waiting for reply…</p>}
            <div className="mt-1"><DeleteTimer createdAt={d.createdAt} /></div>
          </div>
        ))}
      </div>
    </Section>
  );
}

export function TeacherDoubts({ teacherId }: { teacherId: string }) {
  const { doubts } = useCommunity();
  const [ans, setAns] = useState<Record<string, string>>({});
  const list = doubts.filter((d) => d.teacher === teacherId);
  return (
    <Section title="Student doubts" desc={`Doubts auto-delete ${DOUBT_LIFETIME_DAYS} days after they are asked.`}>
      <div className="space-y-2">
        {list.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No doubts right now.</p>}
        {list.map((d) => (
          <div key={d.id} className="rounded-xl border p-3 text-sm">
            <div className="flex items-center gap-2"><IdChip id={d.student} /><span className="font-medium">{d.studentName}</span><span className="ml-auto"><DeleteTimer createdAt={d.createdAt} /></span></div>
            <p className="mt-2">{d.text}</p>{d.file && <FileChip f={d.file} />}
            {d.reply ? <p className="mt-2 rounded-lg bg-success-soft p-2 text-xs"><b>Your reply:</b> {d.reply}</p> : (
              <div className="mt-2 flex gap-2">
                <Input className="h-8 text-xs" placeholder="Write the answer…" value={ans[d.id] ?? ""} onChange={(e) => setAns({ ...ans, [d.id]: e.target.value })} />
                <Button size="sm" onClick={() => { const t = ans[d.id]?.trim(); if (t) { replyDoubt(d.id, t); toast.success("Reply sent"); } }}><Send className="h-4 w-4" /></Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}

export function PersonDialog({ id, onClose, extra }: { id: string | null; onClose: () => void; extra?: ReactNode }) {
  const p = id ? people[id] : undefined;
  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{p?.name ?? id}</DialogTitle><DialogDescription>{id}</DialogDescription></DialogHeader>
        {p ? (
          <dl className="grid grid-cols-[100px_1fr] gap-y-2 text-sm">
            <dt className="text-muted-foreground">Phone</dt><dd className="font-mono">{p.phone}</dd>
            <dt className="text-muted-foreground">Email</dt><dd>{p.email}</dd>
            <dt className="text-muted-foreground">Address</dt><dd>{p.address}</dd>
            {p.school && <><dt className="text-muted-foreground">Details</dt><dd>{p.school}</dd></>}
          </dl>
        ) : <p className="text-sm text-muted-foreground">No details on file yet.</p>}
        {extra}
      </DialogContent>
    </Dialog>
  );
}

const sizeFilters = [
  { v: "all", label: "All sizes", ok: () => true },
  { v: "lt5", label: "Less than 5 MB", ok: (n: number) => n < 5 },
  { v: "5to10", label: "5 – 10 MB", ok: (n: number) => n >= 5 && n <= 10 },
  { v: "gt10", label: "More than 10 MB", ok: (n: number) => n > 10 },
];

export function StorageManager() {
  const { storageLimitMB, doubtMaxMB } = useCommunity();
  const [items, setItems] = useState(seedStorage);
  const [size, setSize] = useState("all");
  const [kind, setKind] = useState("all");
  const used = items.reduce((a, b) => a + b.sizeMB, 0);
  const pct = Math.min(100, (used / storageLimitMB) * 100);
  const f = sizeFilters.find((x) => x.v === size)!;
  const rows = items.filter((i) => f.ok(i.sizeMB) && (kind === "all" || i.kind === kind)).sort((a, b) => b.sizeMB - a.sizeMB);
  return (
    <Section title="Storage control" desc="Everything that takes space — notes, exam history, doubt files. Biggest first.">
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border p-3 sm:col-span-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><HardDrive className="h-3.5 w-3.5" />Used</div>
          <div className="font-mono text-xl font-semibold">{used.toFixed(1)} / {storageLimitMB} MB</div>
          <div className="mt-2 h-2 rounded-full bg-muted"><div className={`h-2 rounded-full ${pct > 85 ? "bg-destructive" : "bg-primary"}`} style={{ width: `${pct}%` }} /></div>
        </div>
        <div className="space-y-1.5 rounded-xl border p-3"><Label className="text-xs">Max total storage (MB)</Label><Input type="number" min={1} value={storageLimitMB} onChange={(e) => setStorageLimit(Math.max(1, +e.target.value))} /></div>
        <div className="space-y-1.5 rounded-xl border p-3"><Label className="text-xs">Max doubt file size (MB)</Label><Input type="number" min={1} value={doubtMaxMB} onChange={(e) => setDoubtMax(Math.max(1, +e.target.value))} /></div>
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <Select value={size} onValueChange={setSize}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>{sizeFilters.map((s) => <SelectItem key={s.v} value={s.v}>{s.label}</SelectItem>)}</SelectContent></Select>
        <Select value={kind} onValueChange={setKind}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>
          {["all", "Note", "Exam history", "Doubt file", "Answer diagram"].map((k) => <SelectItem key={k} value={k}>{k === "all" ? "All types" : k}</SelectItem>)}</SelectContent></Select>
      </div>
      <div className="space-y-2">
        {rows.map((i) => (
          <div key={i.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm">
            <Badge variant="outline">{i.kind}</Badge><span className="min-w-40 flex-1 font-medium">{i.name}</span><IdChip id={i.owner} />
            <span className={`font-mono text-xs ${i.sizeMB > 10 ? "font-semibold text-destructive" : "text-muted-foreground"}`}>{i.sizeMB.toFixed(1)} MB</span>
            <Button size="sm" variant="ghost" aria-label={`Delete ${i.name}`} onClick={() => { setItems((x) => x.filter((y) => y.id !== i.id)); toast(`Deleted ${i.name}`); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
          </div>
        ))}
        {rows.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Nothing matches this filter.</p>}
      </div>
    </Section>
  );
}

export function NoticeLog({ forId }: { forId?: string }) {
  const { notices } = useCommunity();
  const list = notices.filter((n) => !forId || n.to === forId).slice(0, 8);
  if (!list.length) return null;
  return <div className="space-y-1">{list.map((n, i) => <p key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">{n.channel === "email" ? <Mail className="h-3 w-3" /> : <Bell className="h-3 w-3" />}{n.text}</p>)}</div>;
}
