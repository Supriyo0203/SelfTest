import { ThemeToggle } from "@/components/selftest/ThemeToggle";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BadgeCheck, Loader2, Eye, EyeOff, ArrowRight, BookOpenCheck, ChartNoAxesCombined, ShieldCheck, Users, Sparkles, Github, Linkedin, Youtube, Globe2, Menu, X, GraduationCap, Presentation, Mail, LockKeyhole, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

type LoginOption = "student" | "teacher" | "student-request" | "teacher-request" | "admin";

const loginOptions: { id: LoginOption; label: string; hint: string; icon: typeof GraduationCap }[] = [
  { id: "student", label: "Student Login", hint: "Sign in to your student dashboard", icon: GraduationCap },
  { id: "teacher", label: "Teacher Login", hint: "Manage your classroom", icon: Presentation },
  { id: "student-request", label: "Student Request", hint: "Request to join a teacher's class", icon: UserPlus },
  { id: "teacher-request", label: "Teacher Request", hint: "Apply for a teacher account", icon: Mail },
  { id: "admin", label: "Admin Login", hint: "Platform administration", icon: LockKeyhole },
];

function Landing() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeOption, setActiveOption] = useState<LoginOption>("student");
  return (
    <div className="selftest-landing min-h-screen overflow-hidden">
      <header className="relative z-20 mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-semibold text-white/80 md:flex" aria-label="Main navigation">
          <a className="hover:text-white" href="#home">Home</a><a className="hover:text-white" href="#features">Features</a><a className="hover:text-white" href="#about">About</a><a className="hover:text-white" href="#community">Contact</a>
        </nav>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <button type="button" onClick={() => setSidebarOpen(true)} aria-label="Open account options" aria-expanded={sidebarOpen} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5"><Menu className="h-4 w-4" /><span className="hidden sm:inline">Get Started</span></button>
        </div>
      </header>

      {sidebarOpen && <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} aria-hidden="true" />}
      <aside className={`selftest-account-sidebar fixed inset-y-0 right-0 z-[60] w-[min(390px,90vw)] border-l border-white/30 bg-white/95 p-5 text-slate-950 shadow-2xl backdrop-blur-2xl transition-transform duration-300 dark:border-white/10 dark:bg-slate-950/95 dark:text-white ${sidebarOpen ? "translate-x-0" : "translate-x-full"}`} aria-label="Account options" aria-hidden={!sidebarOpen}>
        <div className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4 dark:border-white/10"><div><p className="text-xl font-extrabold">Welcome to SelfTest</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Choose how you want to continue</p></div><button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close account options" className="rounded-xl p-2 hover:bg-slate-100 dark:hover:bg-white/10"><X className="h-5 w-5" /></button></div>
        <div className="space-y-2">{loginOptions.map(({id,label,hint,icon:Icon})=><button key={id} type="button" onClick={() => {setActiveOption(id);setSidebarOpen(false);document.getElementById("auth")?.scrollIntoView({behavior:"smooth",block:"center"});}} className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-lg ${activeOption===id?"border-indigo-400 bg-indigo-50 shadow-md dark:border-indigo-400 dark:bg-indigo-500/15":"border-slate-200 bg-white hover:border-indigo-300 dark:border-white/10 dark:bg-white/5"}`}><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 text-white"><Icon className="h-5 w-5" /></span><span className="min-w-0 flex-1"><strong className="block text-sm">{label}</strong><small className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{hint}</small></span><ArrowRight className="h-4 w-4 text-indigo-600" /></button>)}</div>
        <div className="mt-7 rounded-2xl bg-indigo-50 p-4 text-indigo-950 dark:bg-indigo-500/10 dark:text-indigo-100"><div className="flex items-center gap-2 text-sm font-bold"><ShieldCheck className="h-5 w-5" /> Secure & trusted</div><p className="mt-1 text-xs leading-5 text-slate-600 dark:text-indigo-100/70">Your learning space, classroom and account access in one place.</p></div>
      </aside>

      <main id="home" className="relative z-10 mx-auto grid max-w-[1440px] items-center gap-10 px-5 pb-14 pt-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-14 lg:pt-10">
        <section className="order-2 text-white lg:order-1">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-indigo-100 shadow-xl backdrop-blur-xl"><Sparkles className="h-4 w-4 text-cyan-300" /> Smart Learning Platform</div>
          <h1 className="max-w-3xl text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl xl:text-7xl">Learn Smarter.<br /><span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-cyan-300 bg-clip-text text-transparent">Test Better.</span></h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-indigo-100/85 sm:text-xl">A complete platform for students, teachers and administrators to learn, practise and grow.</p>
          <div className="mt-8 flex flex-wrap gap-3"><button type="button" onClick={() => setSidebarOpen(true)} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3.5 font-bold text-white shadow-xl transition hover:-translate-y-1">Explore account options <ArrowRight className="h-4 w-4" /></button><a href="#features" className="rounded-full border border-white/30 bg-white/10 px-6 py-3.5 font-semibold text-white backdrop-blur-xl hover:bg-white/20">Explore Features</a></div>
          <div id="features" className="mt-12 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[{icon:BookOpenCheck,title:"Online Tests",desc:"Take secure exams anytime"},{icon:ChartNoAxesCombined,title:"Track Progress",desc:"Monitor your performance"},{icon:Users,title:"Manage Classroom",desc:"For teachers & admins"},{icon:ShieldCheck,title:"Safe & Secure",desc:"Your data is always protected"}].map(({icon:Icon,title,desc})=><div key={title} className="rounded-2xl border border-white/25 bg-white/85 p-4 text-slate-950 shadow-xl backdrop-blur-xl transition hover:-translate-y-1"><div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 text-white"><Icon className="h-5 w-5" /></div><h3 className="text-sm font-bold">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-600">{desc}</p></div>)}
          </div>
          <div id="about" className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/15 pt-6 text-sm text-indigo-100/75"><span><strong className="text-white">One platform</strong> for every role</span><span><strong className="text-white">Teacher-led</strong> classrooms</span><span><strong className="text-white">Focused</strong> practice</span></div>
        </section>
        <div className="order-1 lg:order-2"><AuthCard activeOption={activeOption} />
          <div id="community" className="mt-4 rounded-2xl border border-white/20 bg-white/10 p-4 text-white shadow-xl backdrop-blur-2xl"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-100/70">Connect with SelfTest</p><p className="mt-1 text-sm font-semibold">Follow our learning community</p></div><div className="flex items-center gap-2"><a aria-label="SelfTest GitHub repository" title="GitHub repository" href="https://github.com/Supriyo0203/SelfTest" target="_blank" rel="noreferrer" className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 hover:bg-white/25"><Github className="h-4 w-4" /></a><span title="Add official LinkedIn URL" className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white/45"><Linkedin className="h-4 w-4" /></span><span title="Add official YouTube URL" className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white/45"><Youtube className="h-4 w-4" /></span><span title="Add official website URL" className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white/45"><Globe2 className="h-4 w-4" /></span></div></div><p className="mt-3 text-[11px] text-indigo-100/60">GitHub is connected. Add official URLs to activate the other social profiles.</p></div>
        </div>
      </main>
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pb-10 sm:px-8">
        <GetTheApp />
      </div>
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

function AuthCard({ activeOption }: { activeOption: LoginOption }) {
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
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to send reset email."); }
    finally { setBusy(false); }
  };

  const updateRecoveredPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("new_password") || "");
    if (password.length < 6) { toast.error("Password must contain at least 6 characters."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setRecoveryMode(false);
      toast.success("Password updated. Please sign in with your new password.");
      await supabase.auth.signOut();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to update password."); }
    finally { setBusy(false); }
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
      // The database profile is the approval source of truth. A JWT can briefly
      // carry older app_metadata after a teacher approves a pending student.
      const { data: profileRole, error: roleError } = await (supabase as any)
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();
      if (roleError) throw roleError;
      const role = (profileRole?.role || data.user.app_metadata?.role) as AccountRole | undefined;
      if (!role || !["student", "teacher", "admin"].includes(role)) {
        await supabase.auth.signOut();
        throw new Error("Your account role has not been approved yet. If your teacher has just approved your request, please try signing in again in a moment.");
      }
      if (expectedRole && role !== expectedRole) {
        await supabase.auth.signOut();
        throw new Error(`This account is not registered as ${expectedRole}.`);
      }
      toast.success("Login successful.");
      await navigate({ to: routeForRole(role) });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to sign in. Please try again."); }
    finally { setBusy(false); }
  };

  const signUpStudent = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const teacherId = String(form.get("teacher_id") || "").trim().toUpperCase();
    const phoneNumber = String(form.get("phone_number") || "").trim();
    const className = String(form.get("class_name") || "").trim();
    const section = String(form.get("section") || "").trim();
    if (!/^\d{10}$/.test(phoneNumber)) { toast.error("Enter a valid 10-digit phone number."); return; }
    if (password.length < 6) { toast.error("Password must contain at least 6 characters."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: name, requested_role: "student", teacher_id: teacherId, phone_number: phoneNumber, class_name: className, section } },
      });
      if (error) throw error;
      toast.success("Student request submitted. You can sign in after your teacher approves it.");
      formElement.reset();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to submit your student request."); }
    finally { setBusy(false); }
  };

  const signUpTeacher = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const subject = String(form.get("subject") || "").trim();
    if (password.length < 6) { toast.error("Password must contain at least 6 characters."); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name, requested_role: "teacher", subject } } });
      if (error) throw error;
      if (data.session) await supabase.auth.signOut();
      toast.success("Registration submitted. Your account needs administrator approval before dashboard access.");
      formElement.reset();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to create your account. Please try again."); }
    finally { setBusy(false); }
  };

  const submitButton = (label: string) => <Button className="w-full" variant="hero" type="submit" disabled={busy}>{busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Please wait...</> : label}</Button>;
  const headings: Record<LoginOption, { title: string; subtitle: string }> = {
    student: { title: "Student Login", subtitle: "Continue your learning journey." },
    teacher: { title: "Teacher Login", subtitle: "Welcome back to your classroom." },
    "student-request": { title: "Student Request", subtitle: "Request to join your teacher's classroom." },
    "teacher-request": { title: "Teacher Request", subtitle: "Apply to create your teacher account." },
    admin: { title: "Admin Login", subtitle: "Manage your SelfTest platform." },
  };
  const heading = headings[activeOption];

  return (
    <div id="auth" className="selftest-auth-card h-fit rounded-[2rem] border border-white/70 bg-white/90 p-6 shadow-2xl shadow-indigo-950/25 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/85 lg:sticky lg:top-6">
      <div className="mb-5 flex items-center gap-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-500 text-white shadow-lg"><GraduationCap className="h-7 w-7" strokeWidth={2.8} aria-hidden="true" /></div><div className="min-w-0"><p className="text-sm font-black tracking-tight text-indigo-700 dark:text-indigo-300">SelfTest</p><p className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-white">{recoveryMode ? "Reset Password" : heading.title}</p><p className="text-xs text-slate-600 dark:text-slate-300">{recoveryMode ? "Choose a new secure password." : heading.subtitle}</p></div></div>
      {recoveryMode ? (
        <form className="mt-4 space-y-3" onSubmit={updateRecoveredPassword}><Field label="New password" name="new_password" type="password" placeholder="At least 6 characters" />{submitButton("Update password")}</form>
      ) : activeOption === "student" ? (
        <form className="mt-4 space-y-3" onSubmit={(e) => signIn(e, "student")}><Field label="Student email" name="email" type="email" placeholder="you@school.edu" /><Field label="Password" name="password" type="password" placeholder="Your password" />{submitButton("Student sign in")}</form>
      ) : activeOption === "teacher" ? (
        <form className="mt-4 space-y-3" onSubmit={(e) => signIn(e, "teacher")}><Field label="Teacher email" name="email" type="email" placeholder="you@school.edu" /><Field label="Password" name="password" type="password" placeholder="Your password" />{submitButton("Teacher sign in")}<button type="button" onClick={sendTeacherReset} disabled={busy} className="w-full text-sm font-medium text-primary underline-offset-4 hover:underline disabled:opacity-50">Forgot teacher password?</button></form>
      ) : activeOption === "teacher-request" ? (
        <form className="mt-4 space-y-3" onSubmit={signUpTeacher}><Field label="Full name" name="name" placeholder="Your full name" /><Field label="Teacher email" name="email" type="email" placeholder="you@school.edu" /><Field label="Subject" name="subject" placeholder="Physics" /><Field label="Password" name="password" type="password" placeholder="At least 6 characters" />{submitButton("Submit teacher approval request")}</form>
      ) : activeOption === "student-request" ? (
        <form className="mt-4 space-y-3" onSubmit={signUpStudent}>
          <Field label="Full name" name="name" placeholder="Your full name" />
          <Field label="Student email" name="email" type="email" placeholder="you@school.edu" />
          <Field label="Create password" name="password" type="password" placeholder="At least 6 characters" />
          <Field label="Teacher ID" name="teacher_id" placeholder="Example: TCH-XXXXXXXX" />
          <div className="grid grid-cols-2 gap-3"><Field label="Phone number" name="phone_number" type="tel" inputMode="numeric" maxLength={10} pattern="[0-9]{10}" placeholder="10-digit phone number" /><Field label="Class" name="class_name" placeholder="e.g. 12" /></div>
          <Field label="Section" name="section" placeholder="e.g. A" />
          <p className="text-xs leading-5 text-muted-foreground">Your request will be sent to the teacher linked to this ID. Dashboard access starts only after approval.</p>
          {submitButton("Create account & request to join")}
        </form>
      ) : (
        <form className="mt-4 space-y-3" onSubmit={(e) => signIn(e, "admin")}><Field label="Admin email" name="email" type="email" placeholder="admin@selftest.app" /><Field label="Password" name="password" type="password" placeholder="Your admin password" />{submitButton("Admin sign in")}</form>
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
