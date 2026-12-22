import { ThemeToggle } from "@/components/selftest/ThemeToggle";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BadgeCheck, Check, Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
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
      {
        name: "description",
        content:
          "Join your teacher's verified classroom, read protected notes and take proctored safe-mode exams with AI explanations.",
      },
      { property: "og:title", content: "SelfTest — Teacher-Verified Classrooms & Safe-Mode Exams" },
      {
        property: "og:description",
        content: "Protected study notes, AI answer rationales and proctored exams in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Landing,
});

const teacher = {
  name: "Dr. Ananya Rao",
  id: "TCH-1001",
  subject: "Physics",
  experience: "12 years teaching",
  bio: "I help JEE and NEET students turn tricky mechanics into everyday intuition — small steps, honest practice, no shortcuts.",
  stats: [
    { v: "240+", l: "Students" },
    { v: "38", l: "Mock tests" },
  ],
  topics: ["Laws of Motion", "Work & Energy", "Rotational Dynamics", "Optics"],
};

function TeacherProfile() {
  return (
    <section
      aria-label="Featured teacher"
      className="mt-8 max-w-xl rounded-2xl border bg-card p-5 shadow-sm sm:p-6"
    >
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        Teacher spotlight
      </p>
      <div className="mt-4 flex items-center gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand font-display text-xl text-primary-foreground">
          AR
        </div>
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{teacher.name}</h2>
          <p className="text-sm text-muted-foreground">
            {teacher.subject} · {teacher.experience} ·{" "}
            <span className="font-mono">{teacher.id}</span>
          </p>
        </div>
        <BadgeCheck
          className="ml-auto h-5 w-5 shrink-0 text-primary"
          aria-label="Verified teacher"
        />
      </div>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">“{teacher.bio}”</p>
      <div className="mt-5 grid grid-cols-2 divide-x rounded-2xl bg-secondary text-center">
        {teacher.stats.map((s) => (
          <div key={s.l} className="py-3">
            <div className="font-display text-xl font-semibold text-secondary-foreground">
              {s.v}
            </div>
            <div className="text-xs text-muted-foreground">{s.l}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {teacher.topics.map((t) => (
          <span
            key={t}
            className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground"
          >
            {t}
          </span>
        ))}
      </div>
    </section>
  );
}

function Landing() {
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    let recoveringPassword = false;
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") recoveringPassword = true;
    });

    const restoreSession = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!active || recoveringPassword) return;
      if (error) {
        toast.error(`Unable to restore your session: ${error.message}`);
        return;
      }

      const role = data.session?.user.app_metadata?.["role"];
      if (role === "student" || role === "teacher" || role === "admin") {
        await navigate({ to: routeForRole(role) });
      }
    };

    void restoreSession();
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [navigate]);

  return (
    <div className="min-h-screen overflow-hidden bg-background bg-hero">
      <header className="border-b border-border/70 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-4">
            <a
              href="#auth"
              className="text-sm font-semibold text-primary transition hover:text-primary/80"
            >
              Sign in
            </a>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-7xl items-start gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(380px,0.9fr)] lg:gap-16 lg:pt-14">
        <section aria-labelledby="landing-title" className="mx-auto w-full max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border bg-card/80 px-3 py-1.5 text-xs font-semibold text-primary shadow-sm">
            <BadgeCheck className="h-4 w-4" />A trusted space for teaching and learning
          </div>
          <h1
            id="landing-title"
            className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl"
          >
            Teach it. Protect it.
            <span className="mt-1 block text-primary-glow">Test it, fairly.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Your class, your notes, your tests — in one calm place where students practise honestly.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-sm font-medium text-foreground/80">
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-primary" /> Verified classrooms
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-primary" /> Protected study notes
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-primary" /> Fair, focused exams
            </li>
          </ul>
          <TeacherProfile />
          <GetTheApp />
        </section>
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
    if (!email) {
      toast.error("Enter your teacher account email first.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      toast.success(
        "If this teacher account exists, a password reset link has been sent to its registered email.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to send reset email.");
    } finally {
      setBusy(false);
    }
  };

  const updateRecoveredPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("new_password") || "");
    if (password.length < 6) {
      toast.error("Password must contain at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setRecoveryMode(false);
      toast.success("Password updated. Please sign in with your new password.");
      await supabase.auth.signOut();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update password.");
    } finally {
      setBusy(false);
    }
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
      const role = data.user.app_metadata?.["role"] as AccountRole | undefined;
      if (!role || !["student", "teacher", "admin"].includes(role)) {
        await supabase.auth.signOut();
        throw new Error(
          "Your account role has not been approved yet. Please contact the administrator.",
        );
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
      toast.success(
        "Registration submitted. Your account needs administrator approval before dashboard access.",
      );
      formElement.reset();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to create your account. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const submitButton = (label: string) => (
    <Button className="w-full" variant="hero" type="submit" disabled={busy}>
      {busy ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Please wait...
        </>
      ) : (
        label
      )}
    </Button>
  );

  return (
    <div
      id="auth"
      className="h-fit scroll-mt-6 rounded-3xl border bg-card p-5 shadow-elegant sm:p-7 lg:sticky lg:top-8"
    >
      <div className="mb-5 flex flex-col items-start gap-3 sm:flex-row sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">Welcome to SelfTest</h2>
          <p className="mt-1 text-sm text-muted-foreground">Sign in or create your account.</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
          <LockKeyhole className="h-3.5 w-3.5" />
          Secure access
        </span>
      </div>
      {recoveryMode ? (
        <form className="mt-4 space-y-3" onSubmit={updateRecoveredPassword}>
          <h3 className="font-semibold">Set a new teacher password</h3>
          <Field
            label="New password"
            name="new_password"
            type="password"
            placeholder="At least 6 characters"
          />
          {submitButton("Update password")}
        </form>
      ) : (
        <Tabs defaultValue="student">
          <TabsList
            aria-label="Choose account type"
            className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4"
          >
            <TabsTrigger className="min-w-0 px-2 py-2 text-xs sm:text-sm" value="student">
              Student
            </TabsTrigger>
            <TabsTrigger className="min-w-0 px-2 py-2 text-xs sm:text-sm" value="teacher">
              Teacher
            </TabsTrigger>
            <TabsTrigger className="min-w-0 px-2 py-2 text-xs sm:text-sm" value="request">
              Join
            </TabsTrigger>
            <TabsTrigger className="min-w-0 px-2 py-2 text-xs sm:text-sm" value="admin">
              Admin
            </TabsTrigger>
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
              <button
                type="button"
                onClick={sendTeacherReset}
                disabled={busy}
                className="w-full text-sm font-medium text-primary underline-offset-4 hover:underline disabled:opacity-50"
              >
                Forgot teacher password?
              </button>
            </form>
          </TabsContent>
          <TabsContent value="request">
            <form className="mt-4 space-y-3" onSubmit={signUp}>
              <Field label="Full name" name="name" placeholder="Your full name" />
              <Field label="Teacher email" name="email" type="email" placeholder="you@school.edu" />
              <Field label="Subject" name="subject" placeholder="Physics" />
              <Field
                label="Password"
                name="password"
                type="password"
                placeholder="At least 6 characters"
              />
              {submitButton("Submit teacher approval request")}
            </form>
          </TabsContent>
          <TabsContent value="admin">
            <form className="mt-4 space-y-3" onSubmit={(e) => signIn(e, "admin")}>
              <Field
                label="Admin email"
                name="email"
                type="email"
                placeholder="admin@selftest.app"
              />
              <Field
                label="Password"
                name="password"
                type="password"
                placeholder="Your admin password"
              />
              {submitButton("Admin sign in")}
            </form>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  ...props
}: { label: string; name: string } & React.ComponentProps<typeof Input>) {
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
