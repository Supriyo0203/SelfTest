import { ThemeToggle } from "@/components/selftest/ThemeToggle";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BadgeCheck, Loader2, Eye, EyeOff, ArrowRight, BookOpenCheck, ChartNoAxesCombined, ShieldCheck, Users, Sparkles, Github, Linkedin, Youtube, Globe2 } from "lucide-react";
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
    <div className="selftest-landing min-h-screen overflow-hidden">
      <header className="relative z-10 mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-semibold text-white/80 md:flex" aria-label="Main navigation">
          <a className="hover:text-white" href="#home">Home</a><a className="hover:text-white" href="#features">Features</a><a className="hover:text-white" href="#about">About</a><a className="hover:text-white" href="#community">Community</a>
        </nav>
        <div className="flex items-center gap-3"><ThemeToggle /><a href="#auth" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-indigo-700 shadow-lg transition hover:-translate-y-0.5">Get started <ArrowRight className="h-4 w-4" /></a></div>
      </header>
      <main id="home" className="relative z-10 mx-auto grid max-w-[1440px] items-center gap-10 px-5 pb-14 pt-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-14 lg:pt-10">
        <section className="order-2 text-white lg:order-1">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-indigo-100 shadow-xl backdrop-blur-xl"><Sparkles className="h-4 w-4 text-cyan-300" /> Your smarter learning space</div>
          <h1 className="max-w-3xl text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl xl:text-7xl">Learn smarter.<br /><span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-cyan-300 bg-clip-text text-transparent">Test better.</span></h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-indigo-100/85 sm:text-xl">A connected learning platform for students, teachers and administrators — practise with purpose, build classrooms and grow together.</p>
          <div className="mt-8 flex flex-wrap gap-3"><a href="#features" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-blue-500 px-6 py-3.5 font-bold text-white shadow-xl transition hover:-translate-y-1">Explore features <ArrowRight className="h-4 w-4" /></a><a href="#auth" className="rounded-full border border-white/30 bg-white/10 px-6 py-3.5 font-semibold text-white backdrop-blur-xl hover:bg-white/20">Join SelfTest</a></div>
          <div id="features" className="mt-12 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[{icon:BookOpenCheck,title:"Online tests",desc:"Practise and take exams"},{icon:ChartNoAxesCombined,title:"Track progress",desc:"Understand your growth"},{icon:Users,title:"Classrooms",desc:"Learn with your teacher"},{icon:ShieldCheck,title:"Safe & secure",desc:"Protected learning space"}].map(({icon:Icon,title,desc})=><div key={title} className="rounded-2xl border border-white/20 bg-white/10 p-4 shadow-xl backdrop-blur-xl transition hover:-translate-y-1 hover:bg-white/15"><div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-400 to-blue-400 text-white"><Icon className="h-5 w-5" /></div><h3 className="text-sm font-bold text-white">{title}</h3><p className="mt-1 text-xs leading-5 text-indigo-100/75">{desc}</p></div>)}
          </div>
          <div id="about" className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/15 pt-6 text-sm text-indigo-100/75"><span><strong className="text-white">One platform</strong> for every role</span><span><strong className="text-white">Teacher-led</strong> classrooms</span><span><strong className="text-white">Focused</strong> practice</span></div>
        </section>
        <div className="order-1 lg:order-2"><AuthCard />
          <div id="community" className="mt-4 rounded-2xl border border-white/20 bg-white/10 p-4 text-white shadow-xl backdrop-blur-2xl"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-100/70">Connect with SelfTest</p><p className="mt-1 text-sm font-semibold">Follow our learning community</p></div><div className="flex items-center gap-2"><a aria-label="SelfTest GitHub repository" title="GitHub repository" href="https://github.com/Supriyo0203/SelfTest" target="_blank" rel="noreferrer" className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 hover:bg-white/25"><Github className="h-4 w-4" /></a><span title="Add official LinkedIn URL" className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white/45"><Linkedin className="h-4 w-4" /></span><span title="Add official YouTube URL" className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white/45"><Youtube className="h-4 w-4" /></span><span title="Add official website URL" className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white/45"><Globe2 className="h-4 w-4" /></span></div></div><p className="mt-3 text-[11px] text-indigo-100/60">GitHub is connected. Add official URLs to activate the other social profiles.</p></div>
        </div>
      </main>
      <footer className="relative z-10 border-t border-white/15 bg-slate-950/25 px-5 py-5 text-xs text-indigo-100/65 backdrop-blur-xl sm:px-8"><div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3"><span>© {new Date().getFullYear()} SelfTest. All rights reserved.</span><span>Learn · Practise · Excel</span></div></footer>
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

  const signUp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const subject = String(form.get("subject") || "").trim();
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
            requested_role: "teacher",
            subject,
          },
        },
      });
      if (error) throw error;
      if (data.session) await supabase.auth.signOut();
      toast.success("Registration submitted. Your account needs administrator approval before dashboard access.");
      formElement.reset();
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
    <div id="auth" className="selftest-auth-card h-fit rounded-[2rem] border border-white/70 bg-white/90 p-6 shadow-2xl shadow-indigo-950/25 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/85 lg:sticky lg:top-6">
      <div className="mb-5 flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-500 text-lg font-black text-white shadow-lg">ST</div><div><p className="text-xl font-extrabold tracking-tight">Welcome back!</p><p className="text-xs text-muted-foreground">Sign in or request access to your classroom</p></div></div>
      <p className="mb-5 text-sm text-muted-foreground">Sign in or create your account.</p>
      {recoveryMode ? (
        <form className="mt-4 space-y-3" onSubmit={updateRecoveredPassword}>
          <h3 className="font-semibold">Set a new teacher password</h3>
          <Field label="New password" name="new_password" type="password" placeholder="At least 6 characters" />
          {submitButton("Update password")}
        </form>
      ) : (
        <Tabs defaultValue="student">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="student">Student login</TabsTrigger>
            <TabsTrigger value="teacher">Teacher login</TabsTrigger>
            <TabsTrigger value="request">Teacher request</TabsTrigger>
            <TabsTrigger value="admin">Admin</TabsTrigger>
          </TabsList>
          <TabsContent value="student">
            <form className="mt-4 space-y-3" onSubmit={(e) => signIn(e, "student")}>
              <Field label="Student email" name="email" type="email" placeholder="you@school.edu" />
              <Field label="Password" name="password" type="password" placeholder="Your password" />
              {submitButton("Student sign in")}
            </form>
          </TabsContent>
          <TabsContent value="teacher">
            <form className="mt-4 space-y-3" onSubmit={(e) => signIn(e, "teacher")}>
              <Field label="Teacher email" name="email" type="email" placeholder="you@school.edu" />
              <Field label="Password" name="password" type="password" placeholder="Your password" />
              {submitButton("Teacher sign in")}
              <button type="button" onClick={sendTeacherReset} disabled={busy} className="w-full text-sm font-medium text-primary underline-offset-4 hover:underline disabled:opacity-50">Forgot teacher password?</button>
            </form>
          </TabsContent>
          <TabsContent value="request">
            <form className="mt-4 space-y-3" onSubmit={signUp}>
              <Field label="Full name" name="name" placeholder="Your full name" />
              <Field label="Teacher email" name="email" type="email" placeholder="you@school.edu" />
              <Field label="Subject" name="subject" placeholder="Physics" />
              <Field label="Password" name="password" type="password" placeholder="At least 6 characters" />
              {submitButton("Submit teacher approval request")}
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
      )}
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
