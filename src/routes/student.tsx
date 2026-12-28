import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  BadgeCheck,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Target,
  Plus,
  Clock3,
  ArrowRight,
  LockKeyhole,
  Users,
  Mail,
  UserRound,
} from "lucide-react";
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
        (supabase as any).from("students").select("roll_number, class_name, section").eq("profile_id", user.id).maybeSingle(),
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
      const rawId = user.id.replace(/-/g, "").slice(0, 8).toUpperCase();
      setProfile({
        name: profileRow?.full_name || user.user_metadata?.full_name || user.email || "Student",
        email: profileRow?.email || user.email || "",
        studentId: "STU-" + rawId,
        rollNumber: studentRow?.roll_number || null,
        className: studentRow?.class_name || null,
        section: studentRow?.section || null,
      });
      setLoading(false);
      void loadClassrooms();
    };
    void loadStudent();
    return () => { active = false; };
  }, [loadClassrooms]);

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
      if (error) {
        const message = error.message || "Unable to submit your classroom request.";
        if (error.code === "PGRST202" || /request_to_join_teacher.*(not found|schema cache)|could not find the function/i.test(message)) {
          throw new Error("The multiple-classroom database update is not installed yet. In Supabase SQL Editor, run supabase/migrations/202612260002_multiple_teacher_classrooms.sql, then try again.");
        }
        throw new Error(message);
      }
      toast.success("Your classroom join request has been submitted.");
      setTeacherId("");
      setJoinDialogOpen(false);
      await loadClassrooms();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to submit your classroom request.");
    } finally {
      setJoining(false);
    }
  };

  const pendingRooms = classrooms.filter((room) => room.status === "pending");
  const approvedRooms = classrooms.filter((room) => room.status === "approved");
  const rejectedRooms = classrooms.filter((room) => room.status === "rejected");

  const joinAction = (
    <Dialog open={joinDialogOpen} onOpenChange={setJoinDialogOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-11 rounded-full border-2 bg-white/70 px-4 text-sm shadow-sm hover:bg-white dark:bg-white/5 dark:hover:bg-white/10">
          <Plus className="h-4 w-4" /> Enroll with another teacher
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submitJoinRequest} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Join another classroom</DialogTitle>
            <DialogDescription>Enter the Teacher ID shared by your teacher. Classroom access is available after approval.</DialogDescription>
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
  );

  return (
    <div className="min-h-screen bg-background">
      <AppHeader right={profile?.studentId ? <IdChip id={profile.studentId} /> : null} />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-7 sm:px-6 sm:py-9">
        {loading ? (
          <div className="rounded-3xl border-2 border-foreground bg-card p-6 shadow-card">
            <p className="text-sm text-muted-foreground">Loading your student dashboard...</p>
          </div>
        ) : loadError ? (
          <div role="alert" className="rounded-3xl border-2 border-destructive bg-card p-5 text-sm text-destructive shadow-card">{loadError}</div>
        ) : (
          <>
            <section className="space-y-3" aria-label="Classroom status">
              <div className="flex flex-wrap items-center gap-2">
                {approvedRooms.length > 0 ? (
                  <Link
                    to="/classroom/$teacherId"
                    params={{ teacherId: approvedRooms[0].teacher_id }}
                    aria-label={`Open ${approvedRooms[0].teacher_name}'s classroom`}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-900 shadow-sm transition hover:bg-emerald-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/70"
                  >
                    <BadgeCheck className="h-4 w-4 shrink-0" />
                    Verified by {approvedRooms[0].teacher_name}{approvedRooms[0].subject ? ` · ${approvedRooms[0].subject}` : ""}
                    <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground">
                    <UserRound className="h-4 w-4" /> No verified teacher yet
                  </span>
                )}
                {approvedRooms.length > 1 && (
                  <Link
                    to="/classroom/$teacherId"
                    params={{ teacherId: approvedRooms[1].teacher_id }}
                    aria-label={`Open ${approvedRooms[1].teacher_name}'s classroom`}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-900/70"
                  >
                    +{approvedRooms.length - 1} more classroom{approvedRooms.length > 2 ? "s" : ""}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {pendingRooms.length > 0 && (
                  <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-950 dark:bg-amber-950/60 dark:text-amber-200">
                    <Clock3 className="h-4 w-4" /> Awaiting {pendingRooms[0].teacher_id}
                    {pendingRooms.length > 1 ? ` +${pendingRooms.length - 1}` : ""}
                  </span>
                )}
                {joinAction}
              </div>
            </section>

            <Section title="Scheduled & practice exams" desc="Your upcoming teacher-assigned exams and self-practice sessions.">
              <EmptyState icon={<ClipboardList className="h-6 w-6" />} title="No exams to show yet" text="When an approved teacher publishes an exam, or a practice exam becomes available, it will appear here." />
            </Section>

            <Section title="Performance radar" desc="A snapshot of your exam progress and learning consistency.">
              <div className="grid gap-3 sm:grid-cols-3">
                <Metric icon={<Target className="h-5 w-5" />} label="Exams completed" value="—" />
                <Metric icon={<BadgeCheck className="h-5 w-5" />} label="Average score" value="—" />
                <Metric icon={<ClipboardList className="h-5 w-5" />} label="Accuracy" value="—" />
              </div>
              <p className="mt-4 rounded-2xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground">Your performance insights will appear after you submit exams.</p>
            </Section>

            <Section title="My classrooms" desc="Your teacher-approved classrooms and join requests.">
              {requestsLoading ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Loading your classrooms...</p>
              ) : classrooms.length === 0 ? (
                <EmptyState icon={<Users className="h-6 w-6" />} title="No classrooms joined yet" text="Use “Enroll with another teacher” and enter the Teacher ID to request access." />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {classrooms.map((room) => (
                    <article key={room.request_id} className="rounded-2xl border border-border bg-background/80 p-4 transition hover:border-primary/60 hover:shadow-md">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold">{room.status === "approved" ? room.teacher_name : "Teacher classroom request"}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{room.status === "approved" ? room.subject : room.teacher_id}</p>
                        </div>
                        <StatusPill status={room.status} />
                      </div>
                      {room.status === "approved" ? (
                        <Button asChild className="mt-4 w-full rounded-full" variant="outline">
                          <Link to="/classroom/$teacherId" params={{ teacherId: room.teacher_id }}>Open classroom <ArrowRight className="h-4 w-4" /></Link>
                        </Button>
                      ) : (
                        <p className="mt-4 text-xs text-muted-foreground">
                          {room.status === "pending" ? "Request sent" : "Request not approved"} · {new Date(room.created_at).toLocaleDateString()}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
              {rejectedRooms.length > 0 && <p className="mt-3 text-xs text-muted-foreground">{rejectedRooms.length} request{rejectedRooms.length > 1 ? "s were" : " was"} not approved. You can request to join another teacher.</p>}
            </Section>

            <Section title="Classroom notes" desc="Study materials shared by your approved teachers.">
              <EmptyState icon={<BookOpen className="h-6 w-6" />} title="Your study notes will appear here" text="Open an approved classroom to view the notes and study materials shared by that teacher." />
            </Section>

            <section className="rounded-3xl border border-border bg-card/70 p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-secondary text-primary"><GraduationCap className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{profile?.name || "Student"}</p>
                  <p className="truncate text-sm text-muted-foreground">{profile?.email}</p>
                </div>
                {profile?.studentId && <IdChip id={profile.studentId} />}
              </div>
              {(profile?.rollNumber || profile?.className || profile?.section) && (
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
                  {profile.rollNumber && <span>Roll no. {profile.rollNumber}</span>}
                  {profile.className && <span>Class {profile.className}</span>}
                  {profile.section && <span>Section {profile.section}</span>}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function StatusPill({ status }: { status: Classroom["status"] }) {
  const styles = {
    approved: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200",
    pending: "bg-amber-100 text-amber-950 dark:bg-amber-950/60 dark:text-amber-200",
    rejected: "bg-muted text-muted-foreground",
  };
  const labels = { approved: "Verified", pending: "Awaiting approval", rejected: "Not approved" };
  return <span className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${styles[status]}`}>{labels[status]}</span>;
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background/80 p-4">
      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary">{icon}</div>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="flex min-h-36 flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/20 px-5 py-7 text-center">
      <div className="mb-3 text-muted-foreground">{icon}</div>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
