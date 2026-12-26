import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { BadgeCheck, BookOpen, ClipboardList, GraduationCap, Target, Plus, Clock3, CheckCircle2, ArrowRight } from "lucide-react";
import { AuthGate } from "@/components/selftest/AuthGate";
import { AppHeader, IdChip, Section } from "@/components/selftest/AppHeader";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/student")({
  head: () => ({ meta: [{ title: "Student Dashboard — SelfTest" }, { name: "description", content: "Your SelfTest student dashboard and classrooms." }] }),
  component: () => <AuthGate role="student"><Student /></AuthGate>,
});

type StudentProfile = { name: string; email: string; studentId: string | null; rollNumber: string | null; className: string | null; section: string | null };
type Classroom = { request_id: string; teacher_id: string; teacher_name: string; subject: string; status: "pending" | "approved" | "rejected"; created_at: string };

function Student() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);
  const [teacherId, setTeacherId] = useState("");
  const [joining, setJoining] = useState(false);

  const loadClassrooms = useCallback(async () => {
    setRequestsLoading(true);
    const { data, error } = await (supabase as any).rpc("get_my_student_classrooms");
    if (error) toast.error("Unable to load classrooms: " + error.message);
    else setClassrooms((data || []) as Classroom[]);
    setRequestsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const loadStudent = async () => {
      setLoading(true); setLoadError("");
      const { data: authData, error: authError } = await supabase.auth.getUser();
      const user = authData.user;
      if (authError || !user) { if (active) { setLoadError(authError?.message || "Your login session could not be verified."); setLoading(false); } return; }
      const [{ data: profileRow, error: profileError }, { data: studentRow, error: studentError }] = await Promise.all([
        (supabase as any).from("profiles").select("full_name, email").eq("id", user.id).maybeSingle(),
        (supabase as any).from("students").select("roll_number, class_name, section").eq("profile_id", user.id).maybeSingle(),
      ]);
      if (!active) return;
      if (profileError) { setLoadError("Unable to load your profile: " + profileError.message); setLoading(false); return; }
      if (studentError) { setLoadError("Unable to load your student details: " + studentError.message); setLoading(false); return; }
      const rawId = user.id.replace(/-/g, "").slice(0, 8).toUpperCase();
      setProfile({
        name: profileRow?.full_name || user.user_metadata?.full_name || user.email || "Student",
        email: profileRow?.email || user.email || "",
        studentId: "STU-" + rawId,
        rollNumber: studentRow?.roll_number || null,
        className: studentRow?.class_name || null,
        section: studentRow?.section || null,
      });
      setLoading(false); void loadClassrooms();
    };
    void loadStudent();
    return () => { active = false; };
  }, [loadClassrooms]);

  const submitJoinRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedId = teacherId.trim().toUpperCase();
    if (!normalizedId) { toast.error("Enter a teacher ID."); return; }
    setJoining(true);
    try {
      const { error } = await (supabase as any).rpc("request_to_join_teacher", { p_teacher_id: normalizedId });
      if (error) throw error;
      toast.success("Your classroom join request has been submitted.");
      setTeacherId(""); setJoinDialogOpen(false); await loadClassrooms();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to submit your classroom request."); }
    finally { setJoining(false); }
  };

  const pendingCount = classrooms.filter((r) => r.status === "pending").length;
  const approvedCount = classrooms.filter((r) => r.status === "approved").length;

  return (
    <div className="min-h-screen">
      <AppHeader right={profile ? <><span className="hidden text-sm sm:inline">{profile.name}</span>{profile.studentId && <IdChip id={profile.studentId} />}</> : null} />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
        <section className="rounded-3xl border bg-card p-6 shadow-card">
          <div className="flex flex-wrap items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><GraduationCap className="h-6 w-6" /></div>
            <div><h1 className="text-2xl font-bold">Student Dashboard</h1><p className="text-sm text-muted-foreground">Your real account and classroom information.</p></div>
          </div>
          {loading ? <p className="mt-5 text-sm text-muted-foreground">Loading your Supabase profile...</p>
            : loadError ? <p role="alert" className="mt-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{loadError}</p>
            : profile ? <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Info label="Full name" value={profile.name} /><Info label="Email" value={profile.email || "Not available"} />
              <Info label="Roll number" value={profile.rollNumber || "Not added yet"} />
              <Info label="Class / section" value={[profile.className, profile.section].filter(Boolean).join(" · ") || "Not added yet"} />
            </div> : null}
        </section>

        <Section title="My classrooms" desc="Open an approved teacher's classroom to view their shared notes and exams."
          action={<Dialog open={joinDialogOpen} onOpenChange={setJoinDialogOpen}>
            <DialogTrigger asChild><Button size="sm" variant="hero"><Plus className="h-4 w-4" />Join another teacher</Button></DialogTrigger>
            <DialogContent><form onSubmit={submitJoinRequest} className="space-y-4">
              <DialogHeader><DialogTitle>Join another classroom</DialogTitle><DialogDescription>Enter the Teacher ID shared by your teacher. Access is available after approval.</DialogDescription></DialogHeader>
              <div className="space-y-2"><Label htmlFor="join-teacher-id">Teacher ID</Label><Input id="join-teacher-id" value={teacherId} onChange={(event) => setTeacherId(event.target.value.toUpperCase())} placeholder="TCH-XXXXXXXX" required autoComplete="off" /></div>
              <DialogFooter><Button type="submit" variant="hero" disabled={joining}>{joining ? "Submitting..." : "Send join request"}</Button></DialogFooter>
            </form></DialogContent>
          </Dialog>}>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">Approved classrooms</p><p className="mt-1 text-2xl font-bold">{approvedCount}</p></div>
            <div className="rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">Pending requests</p><p className="mt-1 text-2xl font-bold">{pendingCount}</p></div>
            <div className="rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">Total requests</p><p className="mt-1 text-2xl font-bold">{classrooms.length}</p></div>
          </div>
          {requestsLoading ? <p className="py-5 text-center text-sm text-muted-foreground">Loading classrooms...</p>
            : classrooms.length === 0 ? <EmptyState icon={<BadgeCheck className="h-5 w-5" />} title="No classrooms yet" text="Use “Join another teacher” and enter the Teacher ID to request access." />
            : <div className="grid gap-3 md:grid-cols-2">
              {classrooms.map((room) => <div key={room.request_id} className="rounded-2xl border bg-background p-4 transition hover:border-primary hover:shadow-md">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><p className="font-semibold">{room.status === "approved" ? room.teacher_name : "Teacher classroom request"}</p><p className="text-sm text-muted-foreground">{room.status === "approved" ? room.subject : room.teacher_id}</p></div>
                  <span className={room.status === "approved" ? "rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800" : room.status === "pending" ? "rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800" : "rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground"}>{room.status === "approved" ? "Verified classroom" : room.status === "pending" ? "Awaiting approval" : "Not approved"}</span>
                </div>
                {room.status === "approved" ? <Button asChild className="mt-4 w-full" variant="outline"><Link to="/classroom/$teacherId" params={{ teacherId: room.teacher_id }}>Open classroom <ArrowRight className="h-4 w-4" /></Link></Button>
                  : <p className="mt-3 text-xs text-muted-foreground">Requested {new Date(room.created_at).toLocaleDateString()}</p>}
              </div>)}
            </div>}
        </Section>

        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Scheduled & practice exams" desc="Exams assigned to your approved classrooms."><EmptyState icon={<ClipboardList className="h-5 w-5" />} title="Open a classroom to view exams" text="Each teacher's published exams are shown inside their classroom." /></Section>
          <Section title="Performance" desc="Your results from submitted exams."><EmptyState icon={<Target className="h-5 w-5" />} title="No performance data yet" text="Your scores and topic-wise accuracy will appear after you submit real exams." /></Section>
          <Section title="Classroom notes" desc="Study materials shared by your teachers."><EmptyState icon={<BookOpen className="h-5 w-5" />} title="Open a classroom to view notes" text="Only notes made available by an approved teacher will appear." /></Section>
        </div>
      </main>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words font-semibold">{value}</p></div>;
}
function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <div className="flex min-h-36 flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/20 px-5 py-7 text-center"><div className="mb-3 text-muted-foreground">{icon}</div><p className="font-semibold">{title}</p><p className="mt-1 max-w-md text-sm text-muted-foreground">{text}</p></div>;
}
