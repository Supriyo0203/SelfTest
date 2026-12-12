import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, CheckCircle2, XCircle, Flag, Eraser, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { exams, scoreExam, leaderboard, canJoinExam, canViewPaper, currentStudent, type Exam } from "@/lib/mock-data";
import { useCommunity, saveAttempt } from "@/lib/community-store";
import { ThemeToggle } from "@/components/selftest/ThemeToggle";

export const Route = createFileRoute("/exam/$examId")({
  loader: ({ params }) => {
    const exam = exams.find((e) => e.id === params.examId);
    if (!exam) throw notFound();
    return { exam };
  },
  head: ({ loaderData }) => ({ meta: [
    { title: loaderData ? `${loaderData.exam.title} — SelfTest Safe Mode` : "Exam — SelfTest" },
    { name: "description", content: "Safe-mode exam room." },
    { property: "og:title", content: "SelfTest Safe-Mode Exam" },
    { property: "og:description", content: "Distraction-free proctored exam room." },
    { name: "robots", content: "noindex" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ExamPage,
});

type Phase = "check" | "live" | "done";

function ExamPage() {
  const { exam } = Route.useLoaderData();
  const [phase, setPhase] = useState<Phase>("check");
  const [answers, setAnswers] = useState<Record<string, number | undefined>>({});
  const [violations, setViolations] = useState(0);
  const [forfeit, setForfeit] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const { attempts } = useCommunity();
  const previous = attempts.find((a) => a.examId === exam.id && a.student === currentStudent.id);
  const answersRef = useRef(answers); answersRef.current = answers;
  const violationsRef = useRef(violations); violationsRef.current = violations;

  const finish = useCallback((forfeited = false) => {
    setForfeit(forfeited);
    saveAttempt({ examId: exam.id, student: currentStudent.id, answers: answersRef.current, violations: violationsRef.current, forfeit: forfeited });
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    setPhase("done");
  }, [exam.id]);

  if (phase !== "done" && previous) {
    if (!canViewPaper(exam, new Date())) return <Blocked text="The teacher's paper viewing time has ended." />;
    return <Result exam={exam} answers={previous.answers} violations={previous.violations} forfeit={previous.forfeit} />;
  }
  if (phase === "check" && canJoinExam(exam, new Date()) !== "open") return <Blocked text={canJoinExam(exam, new Date()) === "closed" ? "The last time to join this exam has passed." : "This exam has not started yet."} />;

  if (phase === "check") return <PreCheck exam={exam} streamRef={streamRef} onStart={() => { document.documentElement.requestFullscreen?.().catch(() => {}); setPhase("live"); }} />;
  if (phase === "live") return <Live exam={exam} answers={answers} setAnswers={setAnswers} violations={violations} setViolations={setViolations} stream={streamRef.current} onFinish={finish} />;
  return <Result exam={exam} answers={answers} violations={violations} forfeit={forfeit} />;
}

function PreCheck({ exam, streamRef, onStart }: { exam: Exam; streamRef: React.MutableRefObject<MediaStream | null>; onStart: () => void }) {
  const [camOk, setCamOk] = useState(false);
  const [err, setErr] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const needCam = exam.camera && !exam.selfPractice;
  const enable = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = s; if (videoRef.current) videoRef.current.srcObject = s; setCamOk(true); setErr("");
    } catch { setErr("Camera access was blocked. Allow the camera in your browser to continue."); }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-hero px-4">
      <div className="w-full max-w-lg rounded-3xl border bg-card p-6 shadow-elegant">
        <div className="flex items-center justify-between"><Badge variant="soft">Safe Mode</Badge><ThemeToggle /></div>
        <h1 className="mt-3 text-2xl font-bold">{exam.title}</h1>
        <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
          <li>• {exam.questions.length} questions · {exam.duration} minutes</li>
          <li>• +{exam.marks} for correct, −{exam.negative} for wrong, 0 for skipped</li>
          <li>• Fullscreen is required. Leaving the tab or fullscreen is logged.</li>
          <li className="font-medium text-destructive">• 2 violations will auto-submit your exam.</li>
        </ul>
        {needCam && (
          <div className="mt-5 rounded-xl border p-3">
            <video ref={videoRef} autoPlay muted playsInline className={`aspect-video w-full rounded-lg bg-muted ${camOk ? "" : "hidden"}`} />
            {!camOk && <Button variant="outline" className="w-full" onClick={enable}><Camera className="h-4 w-4" />Enable camera</Button>}
            {err && <p className="mt-2 text-xs text-destructive">{err}</p>}
          </div>
        )}
        <div className="mt-6 flex gap-2">
          <Button asChild variant="ghost"><Link to="/student">Back</Link></Button>
          <Button className="flex-1" variant="hero" disabled={needCam && !camOk} onClick={onStart}>Enter Safe Mode</Button>
        </div>
      </div>
    </div>
  );
}

function Live({ exam, answers, setAnswers, violations, setViolations, stream, onFinish }: {
  exam: Exam; answers: Record<string, number | undefined>; setAnswers: React.Dispatch<React.SetStateAction<Record<string, number | undefined>>>;
  violations: number; setViolations: React.Dispatch<React.SetStateAction<number>>; stream: MediaStream | null; onFinish: (f?: boolean) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [left, setLeft] = useState(exam.duration * 60);
  const [warn, setWarn] = useState("");
  const camRef = useRef<HTMLVideoElement>(null);
  const q = exam.questions[idx]!;

  useEffect(() => { if (camRef.current && stream) camRef.current.srcObject = stream; }, [stream]);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => { if (s <= 1) { onFinish(); return 0; } return s - 1; }), 1000);
    return () => clearInterval(t);
  }, [onFinish]);
  useEffect(() => {
    const hit = (why: string) => setViolations((v) => { const n = v + 1; setWarn(`${why} detected — violation ${n} of 2`); if (n >= 2) setTimeout(() => onFinish(), 50); return n; });
    const vis = () => document.hidden && hit("Tab switch");
    const fs = () => !document.fullscreenElement && hit("Fullscreen exit");
    const block = (e: Event) => e.preventDefault();
    document.addEventListener("visibilitychange", vis); document.addEventListener("fullscreenchange", fs);
    ["copy", "paste", "cut", "contextmenu"].forEach((ev) => document.addEventListener(ev, block));
    return () => { document.removeEventListener("visibilitychange", vis); document.removeEventListener("fullscreenchange", fs); ["copy", "paste", "cut", "contextmenu"].forEach((ev) => document.removeEventListener(ev, block)); };
  }, [onFinish, setViolations]);

  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  const state = (id: string) => marked.has(id) ? "bg-warning text-warning-foreground" : answers[id] !== undefined ? "bg-success text-success-foreground" : "bg-muted";

  return (
    <div className="min-h-screen select-none bg-background">
      <header className="flex h-14 items-center justify-between border-b bg-card px-4">
        <span className="font-bold">SelfTest <span className="font-normal text-muted-foreground">· {exam.title}</span></span>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <span className={`rounded-lg px-3 py-1 font-mono text-lg font-semibold ${left < 60 ? "bg-danger-soft text-destructive" : "bg-secondary"}`}>{mm}:{ss}</span>
          {stream && <video ref={camRef} autoPlay muted playsInline className="h-9 w-14 rounded-full object-cover ring-2 ring-success" />}
        </div>
      </header>
      {warn && <div className="flex items-center gap-2 bg-danger-soft px-4 py-2 text-sm font-medium text-destructive"><AlertTriangle className="h-4 w-4" />{warn}</div>}
      <div className="mx-auto grid max-w-6xl gap-6 p-4 md:grid-cols-[1fr_260px] md:p-8">
        <div className="rounded-2xl border bg-card p-6 shadow-card">
          <div className="text-sm text-muted-foreground">Question {idx + 1} of {exam.questions.length}</div>
          <h2 className="mt-2 text-lg font-semibold">{q.text}</h2>
          <div className="mt-5 space-y-2">
            {q.options.map((o, i) => (
              <button key={i} onClick={() => setAnswers((a) => ({ ...a, [q.id]: i }))}
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${answers[q.id] === i ? "border-primary bg-secondary ring-1 ring-primary" : "hover:bg-muted"}`}>
                <span className="grid h-7 w-7 place-items-center rounded-full border font-mono text-xs">{String.fromCharCode(65 + i)}</span>{o}
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setAnswers((a) => ({ ...a, [q.id]: undefined }))}><Eraser className="h-4 w-4" />Clear response</Button>
            <Button variant="outline" size="sm" onClick={() => setMarked((m) => { const n = new Set(m); n.has(q.id) ? n.delete(q.id) : n.add(q.id); return n; })}><Flag className="h-4 w-4" />{marked.has(q.id) ? "Unmark" : "Mark for review"}</Button>
            <div className="flex-1" />
            <Button variant="ghost" size="sm" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>Previous</Button>
            <Button size="sm" disabled={idx === exam.questions.length - 1} onClick={() => setIdx(idx + 1)}>Save & next</Button>
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-2xl border bg-card p-4 shadow-card">
            <div className="mb-3 text-sm font-semibold">Question palette</div>
            <div className="grid grid-cols-5 gap-2">
              {exam.questions.map((qq, i) => (
                <button key={qq.id} onClick={() => setIdx(i)} className={`h-9 rounded-lg font-mono text-sm ${state(qq.id)} ${i === idx ? "ring-2 ring-primary" : ""}`}>{i + 1}</button>
              ))}
            </div>
            <div className="mt-3 space-y-1 text-xs text-muted-foreground">
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-success" />Answered</div>
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-muted" />Not answered</div>
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-warning" />Marked for review</div>
            </div>
            <div className="mt-3 text-xs">Violations: <span className="font-mono font-semibold">{violations}/2</span></div>
          </div>
          <Button className="w-full" variant="hero" onClick={() => onFinish()}>Submit exam</Button>
          <Button className="w-full" variant="softDanger" onClick={() => { if (confirm("Exit and forfeit this exam?")) onFinish(true); }}><LogOut className="h-4 w-4" />Exit (forfeit)</Button>
        </aside>
      </div>
    </div>
  );
}

function Result({ exam, answers, violations, forfeit }: { exam: Exam; answers: Record<string, number | undefined>; violations: number; forfeit: boolean }) {
  const r = scoreExam(exam, forfeit ? {} : answers);
  const pct = Math.round((r.score / r.total) * 100);
  const rank = [...leaderboard.filter((l) => l.id !== "STU-1024").map((l) => l.score), pct].sort((a, b) => b - a).indexOf(pct) + 1;
  return (
    <div className="min-h-screen bg-hero">
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
        <div className="rounded-3xl border bg-card p-6 shadow-elegant">
          <div className="flex items-center justify-between"><Badge variant={forfeit ? "danger" : "success"}>{forfeit ? "Forfeited" : "Submitted"}</Badge><ThemeToggle /></div>
          <h1 className="mt-2 text-2xl font-bold">{exam.title}</h1>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">
            {[["Score", `${r.score}/${r.total}`], ["Accuracy", `${r.accuracy}%`], ["Correct", r.correct], ["Wrong", r.wrong], ["Rank", `#${rank}`]].map(([l, v]) => (
              <div key={l as string} className="rounded-xl bg-muted p-3"><div className="font-mono text-xl font-semibold">{v}</div><div className="text-xs text-muted-foreground">{l}</div></div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{r.unattempted} unattempted · {violations} integrity violation(s) logged</p>
        </div>
        <div className="space-y-3">
          {exam.questions.map((q, i) => {
            const a = forfeit ? undefined : answers[q.id];
            return (
              <div key={q.id} className="rounded-2xl border bg-card p-5 shadow-card">
                <div className="font-medium">{i + 1}. {q.text}</div>
                <div className="mt-3 grid gap-1.5">
                  {q.options.map((o, oi) => {
                    const cls = oi === q.correct ? "border-success bg-success-soft" : oi === a ? "border-destructive bg-danger-soft" : "";
                    return <div key={oi} className={`flex items-center gap-2 rounded-lg border p-2 text-sm ${cls}`}>
                      {oi === q.correct ? <CheckCircle2 className="h-4 w-4 text-success" /> : oi === a ? <XCircle className="h-4 w-4 text-destructive" /> : <span className="w-4" />}{o}
                      {oi === a && <span className="ml-auto text-xs text-muted-foreground">your answer</span>}
                    </div>;
                  })}
                </div>
                <div className="mt-3 rounded-lg bg-secondary p-3 text-sm text-secondary-foreground"><span className="font-semibold">Why: </span>{q.explanation}
                  {q.explanationFile && (q.explanationFile.kind === "image" && q.explanationFile.url ? <img src={q.explanationFile.url} alt={`Solution diagram for question ${i + 1}`} className="mt-3 max-h-64 rounded-md border" /> : <a className="mt-2 block font-medium underline" href={q.explanationFile.url || undefined} target="_blank" rel="noreferrer">Open solution document: {q.explanationFile.name}</a>)}</div>
              </div>
            );
          })}
        </div>
        <Button asChild variant="outline"><Link to="/student">Back to dashboard</Link></Button>
      </main>
    </div>
  );
}

function Blocked({ text }: { text: string }) {
  return <div className="grid min-h-screen place-items-center bg-hero px-4"><div className="max-w-md rounded-3xl border bg-card p-6 text-center shadow-elegant"><div className="mb-3 flex justify-end"><ThemeToggle /></div><h1 className="text-xl font-bold">Exam unavailable</h1><p className="mt-2 text-sm text-muted-foreground">{text}</p><Button asChild className="mt-5" variant="outline"><Link to="/student">Back to dashboard</Link></Button></div></div>;
}
