import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { BadgeCheck, BookOpen, ClipboardList, GraduationCap, Target } from "lucide-react";
import { AuthGate } from "@/components/selftest/AuthGate";
import { AppHeader, IdChip, Section } from "@/components/selftest/AppHeader";
import { supabase } from "@/integrations/supabase/client";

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

function Student() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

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

      // Match the teacher roster: both use the authenticated student profile UUID.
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
    };

    void loadStudent();
    return () => { active = false; };
  }, []);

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

        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="My teachers" desc="Only teachers linked to your account will appear here.">
            <EmptyState icon={<BadgeCheck className="h-5 w-5" />} title="No verified teacher linked" text="Your teacher details will appear here after a real classroom join request is recorded and approved." />
          </Section>
          <Section title="Scheduled & practice exams" desc="Exams assigned to your approved classrooms.">
            <EmptyState icon={<ClipboardList className="h-5 w-5" />} title="No exams available" text="There are no live exam records to show yet. Demo exam entries have been removed." />
          </Section>
          <Section title="Performance" desc="Your results from submitted exams.">
            <EmptyState icon={<Target className="h-5 w-5" />} title="No performance data yet" text="Your scores and topic-wise accuracy will appear after you submit real exams." />
          </Section>
          <Section title="Classroom notes" desc="Study materials shared by your teachers.">
            <EmptyState icon={<BookOpen className="h-5 w-5" />} title="No notes shared yet" text="Notes will appear here when a linked teacher shares real classroom materials." />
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
