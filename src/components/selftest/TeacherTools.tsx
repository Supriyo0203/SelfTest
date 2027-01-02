import { useEffect, useRef, useState } from "react";
import { Sparkles, Plus, UploadCloud, Trash2, Video, Camera, AlertTriangle, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { IdChip } from "@/components/selftest/AppHeader";
import { generateQuestions, addExam, type Difficulty } from "@/lib/quiz-generator";
import { updateExam, type Exam, type ExamType, type Question } from "@/lib/mock-data";
import { ScanText, Paperclip, Pencil, Copy as CopyIcon } from "lucide-react";
import { checkStorage } from "@/lib/community-store";
import { validateExamSettings } from "@/lib/platform-rules";
import { toast } from "sonner";

export function UploadNoteDialog({ folders, onUpload, onNewFolder }: { folders: string[]; onUpload: (f: File, topic: string, folder: string) => boolean | Promise<boolean>; onNewFolder: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [topic, setTopic] = useState("");
  const [folder, setFolder] = useState(folders[0] ?? "");
  const [newFolder, setNewFolder] = useState("");
  const save = async () => {
    if (!file) { toast.error("Choose a file first"); return; }
    if (!topic.trim()) { toast.error("Give the topic name"); return; }
    let f = folder;
    if (newFolder.trim()) { f = newFolder.trim(); onNewFolder(f); }
    if (!f) { toast.error("Choose or create a folder"); return; }
    setSaving(true);
    try {
      if (!await onUpload(file, topic.trim(), f)) return;
      setOpen(false); setFile(null); setTopic(""); setNewFolder("");
    } finally { setSaving(false); }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><UploadCloud className="h-4 w-4" />Upload note</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Upload a note</DialogTitle><DialogDescription>Give it a topic and put it in a folder.</DialogDescription></DialogHeader>
        <div className="grid gap-3">
          <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed p-4 text-center text-sm text-muted-foreground hover:border-primary">
            <UploadCloud className="h-5 w-5 text-primary" />{file ? file.name : "Click to choose a PDF or file"}
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <div className="space-y-1.5"><Label>Topic name</Label><Input placeholder="e.g. Projectile Motion" value={topic} onChange={(e) => setTopic(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Folder</Label>
              <Select value={folder} onValueChange={setFolder}><SelectTrigger><SelectValue placeholder="Choose" /></SelectTrigger>
                <SelectContent>{folders.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label>…or new folder</Label><Input placeholder="New folder name" value={newFolder} onChange={(e) => setNewFolder(e.target.value)} /></div>
          </div>
        </div>
        <DialogFooter><Button onClick={() => void save()} disabled={saving}>{saving ? "Uploading..." : "Upload"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const blank = (): Question => ({ id: crypto.randomUUID(), topic: "", text: "", options: ["", "", "", ""], correct: 0, explanation: "" });

const toLocal = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

export function ExamBuilder({ topics, onCreated, initial, mode = "new" }: { topics: string[]; onCreated: () => void; initial?: Exam; mode?: "new" | "edit" | "reuse" }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(initial ? (mode === "reuse" ? `${initial.title} (new)` : initial.title) : "");
  const [type, setType] = useState<ExamType>(initial?.type ?? "QUIZ");
  const [duration, setDuration] = useState(initial?.duration ?? 30);
  const [marks, setMarks] = useState(initial?.marks ?? 4);
  const [negative, setNegative] = useState(initial?.negative ?? 1);
  const [when, setWhen] = useState(initial && mode === "edit" ? toLocal(initial.scheduledAt) : "");
  const [proctored, setProctored] = useState(initial?.camera ?? true);
  const [joinWindow, setJoinWindow] = useState(initial?.joinWindow ?? 10);
  const [reviewDays, setReviewDays] = useState(initial?.reviewDays ?? 7);
  const [topic, setTopic] = useState(topics[0] ?? "");
  const [level, setLevel] = useState<Difficulty | "mixed">("medium");
  const [count, setCount] = useState(10);
  const [qs, setQs] = useState<Question[]>(() => initial ? initial.questions.map((q) => ({ ...q, id: mode === "reuse" ? crypto.randomUUID() : q.id, options: [...q.options] })) : []);
  const [draft, setDraft] = useState<Question>(blank);
  const [tab, setTab] = useState("own");
  const [editingId, setEditingId] = useState<string | null>(null);

  const aiGen = () => { setQs((q) => [...q, ...generateQuestions(topic, level, count)]); toast.success(`Added ${count} sample questions`, { description: "Real AI generation is not connected yet." }); };
  const aiSolve = () => {
    if (!draft.text.trim()) { toast.error("Write the question first"); return; }
    const ans = draft.options[draft.correct] || "the marked option";
    setDraft({ ...draft, explanation: `Correct answer: ${ans}. The other options don't satisfy the condition in the question. (AI draft — edit as needed.)` });
  };
  const addOwn = () => {
    if (!draft.text.trim() || draft.options.some((o) => !o.trim())) { toast.error("Fill the question and all 4 options"); return; }
    const question = { ...draft, topic: draft.topic || topic || "General" };
    setQs((q) => editingId ? q.map((x) => x.id === editingId ? question : x) : [...q, question]); setDraft(blank()); setEditingId(null); toast.success(editingId ? "Question updated" : "Question added");
  };
  const save = () => {
    if (!title.trim()) { toast.error("Give the exam a title"); return; }
    if (!qs.length) { toast.error("Add at least one question"); return; }
    if (!when) { toast.error("Set the exam date and time"); return; }
    const scheduled = new Date(when);
    if (!Number.isFinite(scheduled.getTime())) { toast.error("Choose a valid date and time"); return; }
    const data = { title: title.trim(), type, duration, marks, negative, scheduledAt: scheduled.toISOString(), selfPractice: !proctored, camera: proctored, questions: qs, joinWindow, reviewDays };
    const error = validateExamSettings(data);
    if (error) { toast.error(error); return; }
    const bytes = JSON.stringify(data).length / 1e6 + qs.reduce((sum, q) => sum + (q.explanationFile?.sizeMB ?? 0), 0);
    const oldBytes = mode === "edit" && initial ? JSON.stringify(initial).length / 1e6 + initial.questions.reduce((sum, q) => sum + (q.explanationFile?.sizeMB ?? 0), 0) : 0;
    if (!checkStorage(Math.max(0, bytes - oldBytes))) { toast.error("Storage limit reached. Contact admin."); return; }
    // An exam that already took place keeps its history; saving an edit creates a new exam entry.
    const alreadyTaken = mode === "edit" && initial && new Date(initial.scheduledAt) <= new Date();
    if (mode === "edit" && initial && !alreadyTaken) updateExam(initial.id, data); else addExam(data);
    toast.success(alreadyTaken ? `"${title}" saved as a new exam — the earlier one stays in history` : `"${title}" ${mode === "edit" ? "updated" : "saved"} with ${qs.length} questions`); setOpen(false);
    if (mode !== "edit") { setQs([]); setTitle(""); }
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (next && initial) {
        setTitle(mode === "reuse" ? `${initial.title} (new)` : initial.title); setType(initial.type); setDuration(initial.duration);
        setMarks(initial.marks); setNegative(initial.negative); setWhen(mode === "edit" ? toLocal(initial.scheduledAt) : "");
        setProctored(initial.camera); setJoinWindow(initial.joinWindow ?? 10); setReviewDays(initial.reviewDays ?? 7);
        setQs(initial.questions.map((q) => ({ ...q, id: mode === "reuse" ? crypto.randomUUID() : q.id, options: [...q.options] })));
        setDraft(blank()); setEditingId(null);
      }
      setOpen(next);
    }}>
      <DialogTrigger asChild>{mode === "edit" ? <Button size="sm" variant="ghost" aria-label="Edit exam" title="Edit exam"><Pencil className="h-4 w-4" /></Button>
        : mode === "reuse" ? <Button size="sm" variant="ghost" aria-label="Reuse exam" title="Reuse for a new exam"><CopyIcon className="h-4 w-4" /></Button>
        : <Button size="sm"><Plus className="h-4 w-4" />Create new exam</Button>}</DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle>{mode === "edit" ? "Edit exam" : mode === "reuse" ? "Reuse exam for a new date" : "Create new exam"}</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div className="space-y-1.5"><Label>Title</Label><Input placeholder="Thermodynamics Quiz" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1.5"><Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as ExamType)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="MOCK">Mock Test</SelectItem><SelectItem value="QUIZ">Quiz</SelectItem><SelectItem value="PIQ">PIQ</SelectItem></SelectContent></Select></div>
            <div className="space-y-1.5"><Label>Minutes</Label><Input type="number" value={duration} onChange={(e) => setDuration(+e.target.value)} /></div>
            <div className="space-y-1.5"><Label>+ Marks</Label><Input type="number" value={marks} onChange={(e) => setMarks(+e.target.value)} /></div>
            <div className="space-y-1.5"><Label>− Marks</Label><Input type="number" step={0.25} value={negative} onChange={(e) => setNegative(+e.target.value)} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Date & start time</Label><Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></div>
            <label className="flex items-center justify-between rounded-lg bg-muted p-3 text-sm">
              <span><span className="font-medium">{proctored ? "Proctored (camera on)" : "Self-practice"}</span></span>
              <Switch checked={proctored} onCheckedChange={setProctored} />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Last time to join (minutes after start)</Label><Input type="number" min={0} value={joinWindow} onChange={(e) => setJoinWindow(Math.max(0, +e.target.value))} />
              <p className="text-xs text-muted-foreground">After this, students can't enter the exam.</p></div>
            <div className="space-y-1.5"><Label>Students can see the paper for (days)</Label><Input type="number" min={0} value={reviewDays} onChange={(e) => setReviewDays(Math.max(0, +e.target.value))} />
              <p className="text-xs text-muted-foreground">Counted from when the exam ends.</p></div>
          </div>

          <Tabs value={tab} onValueChange={setTab} className="mt-2">
            <TabsList className="grid h-auto w-full grid-cols-3"><TabsTrigger value="ai"><Sparkles className="mr-1 h-4 w-4" />AI questions</TabsTrigger><TabsTrigger value="own">Write my own</TabsTrigger><TabsTrigger value="paper"><ScanText className="mr-1 h-4 w-4" />From paper</TabsTrigger></TabsList>
            <TabsContent value="paper" className="pt-2"><PaperImport /></TabsContent>
            <TabsContent value="ai" className="space-y-3 pt-2">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5"><Label>Topic</Label><Input list="teacher-topics" value={topic} onChange={(e) => setTopic(e.target.value)} />
                  <datalist id="teacher-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist></div>
                <div className="space-y-1.5"><Label>Hard level</Label>
                  <Select value={level} onValueChange={(v) => setLevel(v as Difficulty | "mixed")}><SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="easy">Easy</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="hard">Hard</SelectItem><SelectItem value="mixed">Mixed</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label>Questions</Label><Input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Math.max(1, Math.min(50, +e.target.value)))} /></div>
              </div>
              <Button variant="hero" className="w-full" onClick={aiGen}><Sparkles className="h-4 w-4" />Add sample questions</Button>
            </TabsContent>
            <TabsContent value="own" className="space-y-2 pt-2">
              <Textarea placeholder="Write your question" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                {draft.options.map((o, i) => (
                  <label key={i} className="flex items-center gap-2">
                    <input type="radio" name="correct" checked={draft.correct === i} onChange={() => setDraft({ ...draft, correct: i })} aria-label={`Mark option ${i + 1} correct`} />
                    <Input placeholder={`Option ${i + 1}`} value={o} onChange={(e) => setDraft({ ...draft, options: draft.options.map((x, j) => j === i ? e.target.value : x) })} />
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">Select the circle next to the right answer.</p>
              <Textarea placeholder="Solution / explanation" value={draft.explanation} onChange={(e) => setDraft({ ...draft, explanation: e.target.value })} />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs"><Paperclip className="h-3.5 w-3.5" />{draft.explanationFile ? draft.explanationFile.name : "Add diagram photo or document to the solution"}
                <input type="file" accept="image/*,.pdf,.doc,.docx" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setDraft({ ...draft, explanationFile: { name: f.name, url: URL.createObjectURL(f), kind: f.type.startsWith("image/") ? "image" : "document", sizeMB: f.size / 1e6 } }); }} /></label>
              {draft.explanationFile?.kind === "image" && <img src={draft.explanationFile.url} alt="Solution diagram" className="max-h-32 rounded-md border" />}
              <div className="flex gap-2"><Button variant="outline" onClick={aiSolve}><Wand2 className="h-4 w-4 text-primary" />Write solution with AI</Button><Button onClick={addOwn}><Plus className="h-4 w-4" />{editingId ? "Update question" : "Add question"}</Button></div>
            </TabsContent>
          </Tabs>

          {qs.length > 0 && (
            <div className="space-y-2 rounded-xl border p-3">
              <div className="text-sm font-semibold">{qs.length} questions in this exam</div>
              <div className="max-h-56 space-y-2 overflow-y-auto">
                {qs.map((q, i) => (
                  <div key={q.id} className="flex gap-2 rounded-lg bg-muted p-2 text-xs">
                    <span className="font-mono">{i + 1}.</span>
                    <div className="flex-1"><div className="font-medium">{q.text}</div><div className="text-muted-foreground">✓ {q.options[q.correct]} — {q.explanation}</div>{q.explanationFile && <div className="mt-1 inline-flex items-center gap-1 text-primary"><Paperclip className="h-3 w-3" />{q.explanationFile.name}</div>}</div>
                    <Button size="sm" variant="ghost" aria-label={`Edit question ${i + 1}`} title="Edit question" onClick={() => { setDraft({ ...q, options: [...q.options] }); setEditingId(q.id); setTab("own"); }}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" aria-label={`Remove question ${i + 1}`} title="Remove question" onClick={() => setQs((x) => x.filter((y) => y.id !== q.id))}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter><Button onClick={save}>Save exam</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const liveStudents = [
  { id: "STU-1024", name: "Rohan Mehta" }, { id: "STU-1031", name: "Priya Nair" }, { id: "STU-1039", name: "Aditya Roy" },
  { id: "STU-1041", name: "Kavya Shah" }, { id: "STU-1045", name: "Arjun Das" }, { id: "STU-1052", name: "Vikram Joshi" },
];

export function LiveMonitor({ examTitle }: { examTitle: string }) {
  const [open, setOpen] = useState(false);
  const [flags, setFlags] = useState<Record<string, string>>({});
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | undefined;
    navigator.mediaDevices?.getUserMedia({ video: true }).then((s) => { stream = s; if (videoRef.current) videoRef.current.srcObject = s; }).catch(() => {});
    const t = setInterval(() => {
      const s = liveStudents[Math.floor(Math.random() * liveStudents.length)];
      if (!s) return;
      setFlags((f) => ({ ...f, [s.id]: Math.random() > 0.5 ? "Looking away" : "Face not visible" }));
    }, 6000);
    return () => { clearInterval(t); stream?.getTracks().forEach((x) => x.stop()); };
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline"><Video className="h-4 w-4 text-destructive" />Live monitor</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><span className="h-2 w-2 animate-pulse rounded-full bg-destructive" />Live: {examTitle}</DialogTitle>
          <DialogDescription>Every student's camera stays on during a proctored exam.</DialogDescription></DialogHeader>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {liveStudents.map((s, i) => (
            <div key={s.id} className={`relative aspect-video overflow-hidden rounded-xl border-2 bg-ink ${flags[s.id] ? "border-destructive" : "border-transparent"}`}>
              {i === 0 ? <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
                : <div className="grid h-full place-items-center text-3xl font-semibold text-ink-foreground opacity-60">{s.name.split(" ").map((w) => w[0]).join("")}</div>}
              <div className="absolute left-2 top-2 flex items-center gap-1 rounded bg-background/80 px-1.5 py-0.5 text-[10px] font-medium"><Camera className="h-3 w-3 text-success" />Camera on</div>
              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1"><IdChip id={s.id} />
                {flags[s.id] && <Badge variant="danger" className="cursor-pointer" onClick={() => setFlags((f) => { const n = { ...f }; delete n[s.id]; return n; })}><AlertTriangle className="mr-1 h-3 w-3" />{flags[s.id]}</Badge>}</div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const paperAIs = [
  { id: "lovable", name: "Lovable AI (recommended)", note: "Built in — no key needed. Good for most papers." },
  { id: "gemini", name: "Google Gemini", note: "Strong at reading handwriting and diagrams." },
  { id: "openai", name: "OpenAI (ChatGPT)", note: "Good for typed and printed question papers." },
  { id: "claude", name: "Anthropic Claude", note: "Good for long PDFs with many questions." },
];

function PaperImport() {
  const [provider, setProvider] = useState("lovable");
  const [file, setFile] = useState<File | null>(null);
  useEffect(() => { const saved = localStorage.getItem("selftest-paper-ai"); if (saved && paperAIs.some((a) => a.id === saved)) setProvider(saved); }, []);
  const choose = (v: string) => { setProvider(v); localStorage.setItem("selftest-paper-ai", v); };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><Label>Choose your paper conversion AI</Label><Badge variant="warning">Not connected</Badge></div>
      <Select value={provider} onValueChange={choose}><SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>{paperAIs.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select>
      <p className="text-xs text-muted-foreground">{paperAIs.find((a) => a.id === provider)?.note} Your choice is remembered.</p>
      <p className="text-xs text-muted-foreground">Your AI must be connected before conversion. A premium chat subscription does not include API access. No keys are collected in this preview.</p>
      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed p-4 text-sm"><UploadCloud className="h-4 w-4 shrink-0" /><span className="min-w-0 break-all">{file ? file.name : "Upload handwritten / PYQ photo or PDF"}</span>
        <input aria-label="Handwritten or PYQ paper" type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
      <Button variant="outline" className="w-full" disabled><ScanText className="h-4 w-4" />Connect AI to convert this paper</Button>
    </div>
  );
}
