import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { BadgeCheck, BookOpen, ClipboardList, GraduationCap, Target, Plus, Clock3, CheckCircle2 } from "lucide-react";
import { AuthGate } from "@/components/selftest/AuthGate";
import { AppHeader, IdChip, Section } from "@/components/selftest/AppHeader";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/student")({
  head: () => ({ meta: [
    { title: "Student Dashboard — SelfTest" },
    { name: "description", content: "Your SelfTest student dashboard and classroom information." },
  ] }),
  component: () => <AuthGate role="student"><Student /></AuthGate>,
});

type StudentProfile = {
  name: string;
  email: string;
  studentId: string | null;
  rollNumber: string | null;
  className: string | null;
  section: string | null;
};

type JoinRequest = {
  id: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

function Student() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);
  const [teacherId, setTeacherId] = useState("");
  const [joining, setJoining] = useState(false);

  const loadJoinRequests = useCallback(async () => {
    setRequestsLoading(true);
    const { data, error } = await (supabase as any)
      .from("student_requests")
      .select("id, status, created_at")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Unable to load your classroom request statuses: " + error.message);
    } else {
      setJoinRequests((data || []) as JoinRequest[]);
    }
    setRequestsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const loadStudent = async () => {
      setLoading(true);
      setLoadError("");
      const { data: authData, error: authError } = await supabase.auth.getUser();
      const user = authData.user;
      if (authError || !user) {
        if (active) {
          setLoadError(authError?.message || "Your login session could not be verified.");
          setLoading(false);
        }
        return;
      }

      const [{ data: profileRow, error: profileError }, { data: studentRow, error: studentError }] = await Promise.all([
        (supabase as any).from("profiles").select("full_name, email").eq("id", user.id).maybeSingle(),
        (supabase as any).from("students").select("id, roll_number, class_name, section").eq("profile_id", user.id).maybeSingle(),
      ]);

      if (!active) return;
      if (profileError) {
        setLoadError("Unable to load your profile: " + profileError.message);
        setLoading(false);
        return;
      }
      if (studentError) {
        setLoadError("Unable to load your student details: " + studentError.message);
        setLoading(false);
        return;
      }

      const rawId = user.id ? String(user.id).replace(/-/g, "").slice(0, 8).toUpperCase() : null;
      setProfile({
        name: profileRow?.full_name || user.user_metadata?.full_name || user.email || "Student",
        email: profileRow?.email || user.email || "",
        studentId: rawId ? "STU-" + rawId : null,
        rollNumber: studentRow?.roll_number || null,
        className: studentRow?.class_name || null,
        section: studentRow?.section || null,
      });
      setLoading(false);
      void loadJoinRequests();
    };

    void loadStudent();
    return () => { active = false; };
  }, [loadJoinRequests]);

  const submitJoinRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedId = teacherId.trim().toUpperCase();
    if (!normalizedId) {
      toast.error("Enter a teacher ID.");
      return;
    }
    setJoining(true);
    try {
      const { error } = await (supabase as any).rpc("request_to_join_teacher", { p_teacher_id: normalizedId });
      if (error) throw error;
      toast.success("Your classroom join request has been submitted.");
      setTeacherId("");
      setJoinDialogOpen(false);
      await loadJoinRequests();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to submit your classroom request.");
    } finally {
      setJoining(false);
    }
  };

  const pendingCount = joinRequests.filter((request) => request.status === "pending").length;
  const approvedCount = joinRequests.filter((request) => request.status === "approved").length;

  return (
    <div className="min-h-screen">
      <AppHeader right={profile ? <><span className="hidden text-sm sm:inline">{profile.name}</span>{profile.studentId && <IdChip id={profile.studentId} />}</> : null} />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
        <section className="rounded-3xl border bg-card p-6 shadow-card">
          <div className="flex flex-wrap items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><GraduationCap className="h-6 w-6" /></div>
            <div>
              <h1 className="text-2xl font-bold">Student Dashboard</h1>
              <p className="text-sm text-muted-foreground">Your real account and classroom information.</p>
            </div>
          </div>
          {loading ? (
            <p className="mt-5 text-sm text-muted-foreground">Loading your Supabase profile...</p>
          ) : loadError ? (
            <p role="alert" className="mt-5 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{loadError}</p>
          ) : profile ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Info label="Full name" value={profile.name} />
              <Info label="Email" value={profile.email || "Not available"} />
              <Info label="Roll number" value={profile.rollNumber || "Not added yet"} />
              <Info label="Class / section" value={[profile.className, profile.section].filter(Boolean).join(" · ") || "Not added yet"} />
            </div>
          ) : null}
        </section>

        <Section title="My classrooms" desc="Check your join request status. Teacher names and verification details are kept private here."
          action={
            <Dialog open={joinDialogOpen} onOpenChange={setJoinDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="hero"><Plus className="h-4 w-4" />Join another teacher</Button>
              </DialogTrigger>
              <DialogContent>
                <form onSubmit={submitJoinRequest} className="space-y-4">
                  <DialogHeader>
                    <DialogTitle>Join another classroom</DialogTitle>
                    <DialogDescription>Enter the Teacher ID shared by your teacher. Your request will appear here until it is reviewed.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-2">
                    <Label htmlFor="join-teacher-id">Teacher ID</Label>
                    <Input id="join-teacher-id" value={teacherId} onChange={(event) => setTeacherId(event.target.value.toUpperCase())} placeholder="TCH-XXXXXXXX" required autoComplete="off" />
                  </div>
                  <DialogFooter>
                    <Button type="submit" variant="hero" disabled={joining}>{joining ? "Submitting..." : "Send join request"}</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          }>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">Approved classrooms</p><p className="mt-1 text-2xl font-bold">{approvedCount}</p></div>
            <div className="rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">Pending requests</p><p className="mt-1 text-2xl font-bold">{pendingCount}</p></div>
            <div className="rounded-xl border bg-background p-3"><p className="text-xs text-muted-foreground">Total requests</p><p className="mt-1 text-2xl font-bold">{joinRequests.length}</p></div>
          </div>
          {requestsLoading ? (
            <p className="py-5 text-center text-sm text-muted-foreground">Loading classroom requests...</p>
          ) : joinRequests.length === 0 ? (
            <div className="mt-3"><EmptyState icon={<BadgeCheck className="h-5 w-5" />} title="No classroom requests yet" text="Use “Join another teacher” and enter the Teacher ID to request access to a classroom." /></div>
          ) : (
            <div className="mt-3 space-y-2">
              {joinRequests.map((request) => (
                <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background p-3">
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-primary">
                      {request.status === "approved" ? <CheckCircle2 className="h-5 w-5" /> : request.status === "pending" ? <Clock3 className="h-5 w-5" /> : <BadgeCheck className="h-5 w-5" />}
                    </div>
                    <div><p className="font-medium">Classroom join request</p><p className="text-xs text-muted-foreground">Submitted {new Date(request.created_at).toLocaleDateString()}</p></div>
                  </div>
                  <span className={request.status === "approved" ? "rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800" : request.status === "pending" ? "rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800" : "rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground"}>
                    {request.status === "approved" ? "Approved" : request.status === "pending" ? "Awaiting approval" : "Not approved"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Section>

        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="Scheduled & practice exams" desc="Exams assigned to your approved classrooms.">
            <EmptyState icon={<ClipboardList className="h-5 w-5" />} title="No exams available" text="There are no live exam records to show yet. Exam details will appear when a teacher schedules them." />
          </Section>
          <Section title="Performance" desc="Your results from submitted exams.">
            <EmptyState icon={<Target className="h-5 w-5" />} title="No performance data yet" text="Your scores and topic-wise accuracy will appear after you submit real exams." />
          </Section>
          <Section title="Classroom notes" desc="Study materials shared by your teachers.">
            <EmptyState icon={<BookOpen className="h-5 w-5" />} title="No notes shared yet" text="Notes will appear here when classroom materials are shared." />
          </Section>
        </div>
      </main>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 rounded-xl border bg-background p-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="mt-1 break-words font-semibold">{value}</p>
  </div>;
}

function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <div className="flex min-h-36 flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/20 px-5 py-7 text-center">
    <div className="mb-3 text-muted-foreground">{icon}</div>
    <p className="font-semibold">{title}</p>
    <p className="mt-1 max-w-md text-sm text-muted-foreground">{text}</p>
  </div>;
}
