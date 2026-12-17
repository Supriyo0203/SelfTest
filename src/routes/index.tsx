import { ThemeToggle } from "@/components/selftest/ThemeToggle";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BadgeCheck, Loader2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Logo } from "@/components/selftest/AppHeader";
import { toast } from "sonner";
import { GetTheApp } from "@/components/selftest/GetTheApp";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SelfTest — Teacher-Verified Classrooms & Safe-Mode Exams" },
      { name: "description", content: "Join your teacher's verified classroom, read protected notes and take proctored safe-mode exams with AI explanations." },
      { property: "og:title", content: "SelfTest — Teacher-Verified Classrooms & Safe-Mode Exams" },
      { property: "og:description", content: "Protected study notes, AI answer rationales and proctored exams in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Landing,
});

const teacher = {
  name: "Dr. Ananya Rao", id: "TCH-1001", subject: "Physics", experience: "12 years teaching",
  bio: "I help JEE and NEET students turn tricky mechanics into everyday intuition — small steps, honest practice, no shortcuts.",
  stats: [{ v: "240+", l: "Students" }, { v: "38", l: "Mock tests" }],
  topics: ["Laws of Motion", "Work & Energy", "Rotational Dynamics", "Optics"],
};

function TeacherProfile() {
  return (
    <section aria-label="Featured teacher" className="mt-10 max-w-xl rounded-3xl border bg-card p-6 shadow-card">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent-foreground">Meet a teacher</p>
      <div className="mt-4 flex items-center gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-primary font-display text-2xl text-primary-foreground">AR</div>
        <div className="min-w-0">
          <h2 className="text-2xl font-semibold">{teacher.name}</h2>
          <p className="text-sm text-muted-foreground">{teacher.subject} · {teacher.experience} · <span className="font-mono">{teacher.id}</span></p>
        </div>
        <BadgeCheck className="ml-auto h-6 w-6 shrink-0 text-primary" aria-label="Verified" />
      </div>
      <p className="mt-4 text-foreground/80">“{teacher.bio}”</p>
      <div className="mt-5 grid grid-cols-2 divide-x rounded-2xl bg-secondary text-center">
        {teacher.stats.map((s) => <div key={s.l} className="py-3"><div className="font-display text-xl font-semibold text-secondary-foreground">{s.v}</div><div className="text-xs text-muted-foreground">{s.l}</div></div>)}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {teacher.topics.map((t) => <span key={t} className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">{t}</span>)}
      </div>
    </section>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Logo />
        <div className="flex items-center gap-3"><a href="#auth" className="text-sm font-medium text-primary">Sign in</a><ThemeToggle /></div>
      </header>
      <main className="mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-10 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
        <div>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] sm:text-6xl">
            Teach it. Protect it.<br /><em className="text-primary-glow">Test it, fairly.</em>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Your class, your notes, your tests — in one calm place where students practise honestly.
          </p>
          <TeacherProfile />
          <GetTheApp />
        </div>
        <AuthCard />
      </main>
    </div>
  );
}

type AccountRole = "student" | "teacher" | "admin";

function routeForRole(role: AccountRole) {
  if (role === "student") return "/student" as const;
  if (role === "teacher") return "/teacher" as const;
  return "/admin" as const;
}

function AuthCard() {
  const navigate = useNavigate();
  const [teacherId, setTeacherId] = useState("");
  const [busy, setBusy] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const sendTeacherReset = async (event: React.MouseEvent<HTMLButtonElement>) => {
    const form = event.currentTarget.closest("form");
    const email = String(new FormData(form ?? undefined).get("email") || "").trim();
    if (!email) { toast.error("Enter your teacher account email first."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      if (error) throw error;
      toast.success("If this teacher account exists, a password reset link has been sent to its registered email.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to send reset email.");
    } finally { setBusy(false); }
  };

  const updateRecoveredPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("new_password") || "");
    if (password.length < 6) { toast.error("Password must contain at least 6 characters."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setRecoveryMode(false);
      toast.success("Password updated. Please sign in with your new password.");
      await supabase.auth.signOut();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update password.");
    } finally { setBusy(false); }
  };

  const signIn = async (event: React.FormEvent<HTMLFormElement>, expectedRole?: AccountRole) => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const role = data.user.app_metadata?.role as AccountRole | undefined;
      if (!role || !["student", "teacher", "admin"].includes(role)) {
        await supabase.auth.signOut();
        throw new Error("Your account role has not been approved yet. Please contact the administrator.");
      }
      if (expectedRole && role !== expectedRole) {
        await supabase.auth.signOut();
        throw new Error(`This account is not registered as ${expectedRole}.`);
      }
      toast.success("Login successful.");
      await navigate({ to: routeForRole(role) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const signUp = async (event: React.FormEvent<HTMLFormElement>, role: "student" | "teacher") => {
    event.preventDefault();
    if (busy) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const subject = String(form.get("subject") || "").trim();
    const code = teacherId.trim().toUpperCase();

    if (role === "student" && !/^TCH-\d{4}$/.test(code)) {
      toast.error("Enter a valid teacher ID in the format TCH-1001.");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must contain at least 6 characters.");
      return;
    }

    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
            requested_role: role,
            teacher_id: role === "student" ? code : null,
            subject: role === "teacher" ? subject : null,
          },
        },
      });
      if (error) throw error;
      if (data.session) await supabase.auth.signOut();
      toast.success("Registration submitted. Your account needs administrator approval before dashboard access.");
      formElement.reset();
      setTeacherId("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create your account. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const submitButton = (label: string) => (
    <Button className="w-full" variant="hero" type="submit" disabled={busy}>
      {busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Please wait...</> : label}
    </Button>
  );

  return (
    <div id="auth" className="h-fit rounded-3xl border bg-card p-6 shadow-elegant lg:sticky lg:top-20">
      <h2 className="text-xl font-bold">Welcome to SelfTest</h2>
      <p className="mb-5 text-sm text-muted-foreground">Sign in or create your account.</p>
      <Tabs defaultValue="login">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="login">Login</TabsTrigger>
          <TabsTrigger value="student">Student</TabsTrigger>
          <TabsTrigger value="teacher">Teacher</TabsTrigger>
          <TabsTrigger value="admin">Admin</TabsTrigger>
        </TabsList>
        <TabsContent value="login">
          <form className="mt-4 space-y-3" onSubmit={(e) => signIn(e)}>
            <Field label="Email" name="email" type="email" placeholder="you@school.edu" />
            <Field label="Password" name="password" type="password" placeholder="Your password" />
            {submitButton("Sign in")}\n            <button type="button" onClick={sendTeacherReset} disabled={busy} className="w-full text-sm font-medium text-primary underline-offset-4 hover:underline disabled:opacity-50">Forgot teacher password?</button>
          </form>
        </TabsContent>
        <TabsContent value="student">
          <form className="mt-4 space-y-3" onSubmit={(e) => signUp(e, "student")}>
            <Field label="Full name" name="name" placeholder="Your full name" />
            <Field label="Email" name="email" type="email" placeholder="you@school.edu" />
            <Field label="Password" name="password" type="password" placeholder="At least 6 characters" />
            <div className="space-y-1.5">
              <Label htmlFor="student-teacher-id">Teacher ID</Label>
              <Input id="student-teacher-id" name="teacher_id" required className="font-mono uppercase" placeholder="TCH-1001" value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)} />
              <p className="text-xs text-muted-foreground">Your teacher must verify this ID before your account is activated.</p>
            </div>
            {submitButton("Create student account")}
          </form>
        </TabsContent>
        <TabsContent value="teacher">
          <form className="mt-4 space-y-3" onSubmit={(e) => signUp(e, "teacher")}>
            <Field label="Full name" name="name" placeholder="Your full name" />
            <Field label="Email" name="email" type="email" placeholder="you@school.edu" />
            <Field label="Subject" name="subject" placeholder="Physics" />
            <Field label="Password" name="password" type="password" placeholder="At least 8 characters" />
            {submitButton("Request teacher account")}
          </form>
        </TabsContent>
        <TabsContent value="admin">
          <form className="mt-4 space-y-3" onSubmit={(e) => signIn(e, "admin")}>
            <Field label="Admin email" name="email" type="email" placeholder="admin@selftest.app" />
            <Field label="Password" name="password" type="password" placeholder="Your admin password" />
            {submitButton("Admin sign in")}
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Field({ label, name, type = "text", ...props }: { label: string; name: string } & React.ComponentProps<typeof Input>) {
  const [showPassword, setShowPassword] = useState(false);
  const id = name;
  const isPassword = type === "password";
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          name={name}
          required
          type={isPassword && showPassword ? "text" : type}
          className={isPassword ? "pr-10" : undefined}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
