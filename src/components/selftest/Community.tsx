import { useEffect, useState, type ReactNode } from "react";
import { Megaphone, MessageCircle, Send, Paperclip, Trash2, Mail, Bell, HardDrive, FileText, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Section, IdChip } from "@/components/selftest/AppHeader";
import { useCommunity, postAnnouncement, addComment, askDoubt, replyDoubt, doubtStatus, setDoubtMax, setStorageLimit, storageInventory, deleteStorageItem, processDoubtExpiry } from "@/lib/community-store";
import { people, DOUBT_LIFETIME_DAYS, type Attachment } from "@/lib/mock-data";
import { canCommentOnAnnouncement, matchesStorageSize } from "@/lib/platform-rules";

export function useDoubtExpiry() {
  useEffect(() => { processDoubtExpiry(); const t = setInterval(() => processDoubtExpiry(), 60000); return () => clearInterval(t); }, []);
}
import { toast } from "sonner";

type Me = { id: string; name: string; role: "admin" | "teacher" | "student" };
const ago = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export function AnnouncementBoard({ me, canPost, desc, teacherIds = [] }: { me: Me; canPost: boolean; desc: string; teacherIds?: string[] }) {
  const { announcements: all } = useCommunity();
  const announcements = all.filter((a) => me.role === "admin" ? a.role === "admin" : me.role === "teacher" ? a.role === "admin" || a.by === me.id : a.role === "teacher" && teacherIds.includes(a.by));
  const canComment = (a: (typeof all)[number]) => canCommentOnAnnouncement(me.role, a.role);
  const [text, setText] = useState("");
  const [reply, setReply] = useState<Record<string, string>>({});
  const post = () => {
    if (!text.trim() || me.role === "student") return;
    const n = postAnnouncement({ by: me.id, name: me.name, role: me.role, text: text.trim() });
    setText("");
    toast.success("Announcement posted", { description: me.role === "teacher" ? `${n} students will be emailed once email sending is connected` : `${n} teachers notified in their dashboard` });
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
        {announcements.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No announcements yet.</p>}
        {announcements.map((a) => (
          <div key={a.id} className="card-pop rounded-2xl bg-card p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant={a.role === "admin" ? "warning" : "soft"} className="capitalize">{a.role}</Badge>
              <span className="font-medium text-foreground">{a.name}</span><span>{ago(a.at)}</span>
            </div>
            <p className="mt-2 text-sm">{a.text}</p>
            {a.comments.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {a.comments.map((c, i) => <p key={i} className="w-fit max-w-full rounded-2xl rounded-tl-sm bg-muted px-3 py-1.5 text-xs"><span className="font-semibold">{c.name}:</span> {c.text}</p>)}
              </div>
            )}
            {canComment(a) && (
              <div className="mt-2 flex gap-2">
                <Input className="h-9 rounded-full text-xs" placeholder="Drop a comment…" value={reply[a.id] ?? ""} onChange={(e) => setReply({ ...reply, [a.id]: e.target.value })} />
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
  const s = doubtStatus({ createdAt });
  return <span className="text-xs text-muted-foreground">Auto-deletes in {s.hoursLeft} h{s.reminderDue && <span className="ml-1 inline-flex items-center gap-0.5 text-warning-foreground"><Mail className="h-3 w-3" />reminder due</span>}</span>;
}

export function StudentDoubts({ me, teachers }: { me: Me; teachers: { id: string; name: string }[] }) {
  const { doubts, doubtMaxMB } = useCommunity();
  const [teacher, setTeacher] = useState(teachers[0]?.id ?? "");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const send = () => {
    if (!text.trim() && !file) { toast.error("Write your doubt or attach a file"); return; }
    if (file && file.size / 1e6 > doubtMaxMB) { toast.error(`File is too big — max ${doubtMaxMB} MB`); return; }
    const err = askDoubt({ student: me.id, studentName: me.name, teacher, text: text.trim(),
      ...(file ? { file: { name: file.name, url: URL.createObjectURL(file), kind: file.type.startsWith("image/") ? "image" as const : "document" as const, sizeMB: file.size / 1e6 } } : {}) });
    if (err) { toast.error(err); return; }
    setText(""); setFile(null); toast.success("Doubt sent to your teacher");
  };
  const mine = doubts.filter((d) => d.student === me.id);
  return (
    <Section title="Doubt solving" desc={`Ask your teacher. Photos or documents up to ${doubtMaxMB} MB. Doubts delete themselves after ${DOUBT_LIFETIME_DAYS} days, with a reminder a day before.`}>
      <div className="space-y-2">
        <Select value={teacher} onValueChange={setTeacher}><SelectTrigger className="w-full sm:w-64"><SelectValue placeholder="Choose teacher" /></SelectTrigger>
          <SelectContent>{teachers.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent></Select>
        <Textarea placeholder="Type your doubt…" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs"><Paperclip className="h-3.5 w-3.5" />{file ? file.name : "Attach photo / document"}
            <input aria-label="Doubt attachment" type="file" accept="image/*,.pdf,.doc,.docx" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
          <Button size="sm" onClick={send}><Send className="h-4 w-4" />Send doubt</Button>
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {mine.map((d) => (
          <div key={d.id} className="card-pop rounded-2xl bg-card p-4 text-sm">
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
          <div key={d.id} className="card-pop rounded-2xl bg-card p-4 text-sm">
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

export function StorageManager() {
  const st = useCommunity();
  const [cmp, setCmp] = useState<"all" | "less" | "more">("all");
  const [mb, setMb] = useState(5);
  const [kind, setKind] = useState("all");
  const items = storageInventory(st);
  const used = items.reduce((a, b) => a + b.sizeMB, 0);
  const pct = Math.min(100, (used / st.storageLimitMB) * 100);
  const rows = items.filter((i) => matchesStorageSize(i.sizeMB, cmp, mb) && (kind === "all" || i.kind === kind)).sort((a, b) => b.sizeMB - a.sizeMB);
  return (
    <Section title="Storage control" desc="Notes, exam papers, exam history, answer diagrams and doubt files. Biggest first.">
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><HardDrive className="h-3.5 w-3.5" />Used</div>
          <div className="font-mono text-xl font-semibold">{used.toFixed(1)} / {st.storageLimitMB} MB</div>
          <div className="mt-2 h-2 rounded-full bg-muted"><div className={`h-2 rounded-full ${pct > 85 ? "bg-destructive" : "bg-primary"}`} style={{ width: `${pct}%` }} /></div>
        </div>
        <div className="space-y-1.5 rounded-xl border p-3"><Label className="text-xs">Max total storage (MB)</Label><Input type="number" min={1} value={st.storageLimitMB} onChange={(e) => setStorageLimit(+e.target.value)} /></div>
        <div className="space-y-1.5 rounded-xl border p-3"><Label className="text-xs">Max doubt file size (MB)</Label><Input type="number" min={1} value={st.doubtMaxMB} onChange={(e) => setDoubtMax(+e.target.value)} /></div>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select value={cmp} onValueChange={(v) => setCmp(v as typeof cmp)}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All sizes</SelectItem><SelectItem value="less">Less than</SelectItem><SelectItem value="more">More than</SelectItem></SelectContent></Select>
        {cmp !== "all" && <div className="flex items-center gap-1"><Input aria-label="Size in MB" type="number" min={0} className="w-24" value={mb} onChange={(e) => setMb(Math.max(0, +e.target.value))} /><span className="text-sm">MB</span></div>}
        <Select value={kind} onValueChange={setKind}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>
          {["all", "Note", "Exam paper", "Exam history", "Doubt file", "Answer diagram"].map((k) => <SelectItem key={k} value={k}>{k === "all" ? "All types" : k}</SelectItem>)}</SelectContent></Select>
      </div>
      <div className="space-y-2">
        {rows.map((i) => (
          <div key={i.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm">
            <Badge variant="outline">{i.kind}</Badge><span className="min-w-40 flex-1 font-medium">{i.name}</span><IdChip id={i.owner} />
            <span className={`font-mono text-xs ${i.sizeMB > 10 ? "font-semibold text-destructive" : "text-muted-foreground"}`}>{i.sizeMB < 0.1 ? "<0.1" : i.sizeMB.toFixed(1)} MB</span>
            <Button size="sm" variant="ghost" aria-label={`Delete ${i.name}`} onClick={() => { if (confirm(`Delete "${i.name}"?`)) { deleteStorageItem(i.id); toast(`Deleted ${i.name}`); } }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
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
