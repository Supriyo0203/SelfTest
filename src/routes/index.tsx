import { ThemeToggle } from "@/components/selftest/ThemeToggle";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Logo } from "@/components/selftest/AppHeader";
import { users } from "@/lib/mock-data";
import { toast } from "sonner";
import { GetTheApp } from "@/components/selftest/GetTheApp";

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

function AuthCard() {
  const navigate = useNavigate();
  const [tch, setTch] = useState("");
  const [tchError, setTchError] = useState("");

  const studentSignup = (e: React.FormEvent) => {
    e.preventDefault();
    const code = tch.trim().toUpperCase();
    if (!/^TCH-\d{4}$/.test(code) || !users.some((u) => u.id === code && u.role === "teacher")) {
      setTchError("No teacher found with this ID. Ask your teacher for their TCH-XXXX code.");
      return;
    }
    toast.success("Account created — your ID is STU-1057. Waiting for teacher approval.");
    navigate({ to: "/student" });
  };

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
          <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); navigate({ to: "/student" }); }}>
            <Field label="Email" type="email" placeholder="you@school.edu" />
            <Field label="Password" type="password" placeholder="••••••••" />
            <Button className="w-full" variant="hero" type="submit">Sign in</Button>
          </form>
        </TabsContent>
        <TabsContent value="student">
          <form className="mt-4 space-y-3" onSubmit={studentSignup}>
            <Field label="Full name" placeholder="Rohan Mehta" />
            <Field label="Email" type="email" placeholder="you@school.edu" />
            <Field label="Password" type="password" placeholder="Create a password" />
            <div className="space-y-1.5">
              <Label htmlFor="tch">Teacher ID</Label>
              <Input id="tch" required className="font-mono uppercase" placeholder="TCH-1001" value={tch}
                onChange={(e) => { setTch(e.target.value); setTchError(""); }} aria-invalid={!!tchError} />
              {tchError ? <p className="text-xs text-destructive">{tchError}</p> : <p className="text-xs text-muted-foreground">Try TCH-1001 in this demo.</p>}
            </div>
            <Button className="w-full" variant="hero" type="submit">Create student account</Button>
          </form>
        </TabsContent>
        <TabsContent value="teacher">
          <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); toast.success("Teacher account created — your ID is TCH-1013"); navigate({ to: "/teacher" }); }}>
            <Field label="Full name" placeholder="Dr. Ananya Rao" />
            <Field label="Email" type="email" placeholder="you@school.edu" />
            <Field label="Subject" placeholder="Physics" />
            <Field label="Password" type="password" placeholder="Create a password" />
            <Button className="w-full" variant="hero" type="submit">Create teacher account</Button>
          </form>
        </TabsContent>
        <TabsContent value="admin">
          <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); navigate({ to: "/admin" }); }}>
            <Field label="Admin email" type="email" placeholder="admin@selftest.app" />
            <Field label="Password" type="password" placeholder="••••••••" />
            <Button className="w-full" type="submit">Admin sign in</Button>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Field({ label, ...props }: { label: string } & React.ComponentProps<typeof Input>) {
  const id = label.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} required {...props} />
    </div>
  );
}
