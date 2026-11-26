import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck, Lock, Sparkles, MonitorCheck, BadgeCheck, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Logo } from "@/components/selftest/AppHeader";
import { users } from "@/lib/mock-data";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SelfTest — Teacher-Verified Classrooms & Safe-Mode Exams" },
      { name: "description", content: "Join your teacher's verified classroom, read protected notes and take proctored safe-mode exams with AI explanations." },
      { property: "og:title", content: "SelfTest — Teacher-Verified Classrooms & Safe-Mode Exams" },
      { property: "og:description", content: "Protected study notes, AI answer rationales and proctored exams in one place." },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: BadgeCheck, title: "Teacher-Verified Classrooms", text: "Students join with a TCH ID and get approved by their teacher." },
  { icon: Lock, title: "Anti-Screenshot Notes", text: "Watermarked, blur-on-leave notes with per-file permissions." },
  { icon: Sparkles, title: "AI Answer Rationales", text: "Why the right answer is right — and why the others are wrong." },
  { icon: MonitorCheck, title: "Safe-Mode Exams", text: "Fullscreen, tab-switch logging and optional camera proctoring." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-hero">
      <header className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Logo />
        <a href="#auth" className="text-sm font-medium text-primary">Sign in</a>
      </header>
      <main className="mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-10 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-success" /> Built for coaching classes & self-learners
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Teach it. Protect it.<br /><span className="bg-brand bg-clip-text text-transparent">Test it — safely.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            SelfTest gives every teacher a verified classroom, a locked study vault and a distraction-free exam room — so students practise honestly and learn faster.
          </p>
          <div className="mt-6 flex items-center gap-4 rounded-2xl border bg-card p-4 shadow-card sm:max-w-md">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-ink font-mono text-ink-foreground"><Timer className="h-5 w-5" /></div>
            <div className="flex-1">
              <div className="text-xs text-muted-foreground">Physics Full Mock Test #3</div>
              <div className="font-mono text-lg font-semibold">00:42:17 <span className="text-xs font-normal text-success">● proctored</span></div>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {["bg-success","bg-success","bg-warning","bg-muted","bg-success"].map((c,i)=><span key={i} className={`h-4 w-4 rounded ${c}`} />)}
            </div>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border bg-card/80 p-4 backdrop-blur">
                <f.icon className="h-5 w-5 text-primary" />
                <div className="mt-2 font-semibold">{f.title}</div>
                <p className="text-sm text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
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
              <Input id="tch" className="font-mono uppercase" placeholder="TCH-1001" value={tch}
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
      <Input id={id} {...props} />
    </div>
  );
}
