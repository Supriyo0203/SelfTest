import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, CalendarClock, Download, FileText, GraduationCap, Share2 } from "lucide-react";
import { AuthGate } from "@/components/selftest/AuthGate";
import { AppHeader } from "@/components/selftest/AppHeader";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/classroom/$teacherId")({
  head: () => ({ meta: [{ title: "Teacher Classroom — SelfTest" }, { name: "description", content: "Teacher-shared notes and exams." }] }),
  component: () => <AuthGate role="student"><Classroom /></AuthGate>,
});

type Material = { id: string; title: string; topic: string; folder: string; storage_path: string; mime_type: string | null; size_bytes: number; allow_download: boolean; allow_share: boolean; created_at: string };
type ClassroomData = { teacher: { id: string; name: string; subject: string }; materials: Material[]; exams: Array<{ id: string; title: string; exam_type: string; scheduled_at: string; exam_data: Record<string, unknown> }> };

function Classroom() {
  const { teacherId } = useParams({ from: "/classroom/$teacherId" });
  const [data, setData] = useState<ClassroomData | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true); setError("");
      const { data: result, error: rpcError } = await (supabase as any).rpc("get_student_classroom_resources", { p_teacher_id: teacherId });
      if (rpcError) { if (active) { setError(rpcError.message); setLoading(false); } return; }
      const room = result as ClassroomData;
      const signed: Record<string, string> = {};
      await Promise.all((room.materials || []).map(async (item) => {
        const { data: file } = await supabase.storage.from("classroom-notes").createSignedUrl(item.storage_path, 60 * 30);
        if (file?.signedUrl) signed[item.id] = file.signedUrl;
      }));
      if (active) { setData(room); setUrls(signed); setLoading(false); }
    };
    void load();
    return () => { active = false; };
  }, [teacherId]);

  return <div className="min-h-screen"><AppHeader />
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <Button asChild variant="ghost"><Link to="/student"><ArrowLeft className="mr-2 h-4 w-4" />Back to dashboard</Link></Button>
      {loading ? <div className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">Loading classroom...</div>
        : error ? <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 p-5 text-sm text-destructive">{error}</div>
        : data ? <>
          <section className="rounded-3xl bg-ink p-6 text-ink-foreground shadow-card">
            <div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10"><GraduationCap className="h-6 w-6" /></div>
              <div><p className="text-sm opacity-80">Teacher classroom · {data.teacher.subject}</p><h1 className="text-2xl font-bold">{data.teacher.name}</h1><p className="font-mono text-sm opacity-80">{data.teacher.id}</p></div>
            </div>
          </section>
          <section className="space-y-3"><div><h2 className="text-xl font-bold">Shared notes</h2><p className="text-sm text-muted-foreground">Files this teacher has made available to your classroom.</p></div>
            {data.materials.length ? <div className="grid gap-3 sm:grid-cols-2">
              {data.materials.map((item) => <article key={item.id} className="rounded-2xl border bg-card p-4 shadow-sm">
                <div className="flex items-start gap-3"><div className="rounded-xl bg-primary/10 p-2 text-primary"><FileText className="h-5 w-5" /></div><div className="min-w-0 flex-1"><h3 className="font-semibold">{item.title}</h3><p className="text-sm text-muted-foreground">{item.topic} · {item.folder}</p><p className="mt-1 text-xs text-muted-foreground">{(item.size_bytes / 1048576).toFixed(2)} MB</p></div></div>
                {urls[item.id] ? <div className="mt-4 flex gap-2"><Button asChild size="sm" className="flex-1"><a href={urls[item.id]} target="_blank" rel="noreferrer">Open note</a></Button>{item.allow_download && <Button asChild size="sm" variant="outline"><a href={urls[item.id]} download><Download className="h-4 w-4" /><span className="sr-only">Download</span></a></Button>}{item.allow_share && <Button size="sm" variant="outline" onClick={async () => { const shareUrl = urls[item.id]; try { if (navigator.share) await navigator.share({ title: item.title, url: shareUrl }); else { await navigator.clipboard.writeText(shareUrl); toast.success("Note link copied."); } } catch (error) { if (!(error instanceof Error && error.name === "AbortError")) toast.error("Unable to share this note."); } }}><Share2 className="h-4 w-4" /><span className="sr-only">Share</span></Button>}</div> : <p className="mt-3 text-xs text-muted-foreground">File link is temporarily unavailable.</p>}
              </article>)}
            </div> : <Empty icon={<BookOpen className="h-5 w-5" />} title="No notes shared yet" text="The teacher has not made any notes available." />}
          </section>
          <section className="space-y-3"><div><h2 className="text-xl font-bold">Exams & practice</h2><p className="text-sm text-muted-foreground">Published exams from this classroom.</p></div>
            {data.exams.length ? <div className="space-y-2">{data.exams.map((exam) => <article key={exam.id} className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4"><div className="rounded-xl bg-primary/10 p-2 text-primary"><CalendarClock className="h-5 w-5" /></div><div className="min-w-0 flex-1"><h3 className="font-semibold">{exam.title}</h3><p className="text-sm text-muted-foreground">{new Date(exam.scheduled_at).toLocaleString()}</p></div><Badge>{exam.exam_type}</Badge></article>)}</div>
              : <Empty icon={<CalendarClock className="h-5 w-5" />} title="No exams published" text="New exams will appear here when your teacher publishes them." />}
          </section>
        </> : null}
    </main>
  </div>;
}
function Empty({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return <div className="flex min-h-32 flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/20 p-6 text-center"><div className="mb-2 text-muted-foreground">{icon}</div><p className="font-semibold">{title}</p><p className="text-sm text-muted-foreground">{text}</p></div>;
}
