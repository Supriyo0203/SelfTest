import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { GraduationCap, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-500 text-white shadow-md"><GraduationCap className="h-5 w-5" aria-hidden="true" /></span>
      <span className="text-lg font-extrabold">SelfTest</span>
    </Link>
  );
}

export function AppHeader({ right }: { right?: ReactNode }) {
  const navigate = useNavigate();
  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) { toast.error(error.message); return; }
    toast.success("You have been logged out.");
    await navigate({ to: "/" });
  };
  return (
    <header className="sticky top-0 z-30 border-b border-white/30 bg-white/75 shadow-sm backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Logo />
        <div className="flex items-center gap-3">{right}<button type="button" onClick={logout} className="inline-flex items-center gap-2 rounded-xl border border-indigo-200/70 bg-white/70 px-3 py-2 text-sm font-semibold text-foreground transition hover:border-indigo-400 hover:bg-indigo-50 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10" aria-label="Log out"><LogOut className="h-4 w-4" /><span className="hidden sm:inline">Logout</span></button><ThemeToggle /></div>
      </div>
    </header>
  );
}

export function IdChip({ id }: { id: string }) {
  return <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-secondary-foreground">{id}</span>;
}

export function Section({ title, desc, action, children }: { title: string; desc?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-3xl border-2 border-foreground bg-card p-5 shadow-card dark:border-border">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl">{title}</h2>
          {desc && <p className="text-sm text-muted-foreground">{desc}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Kpi({ label, value, icon, tone = "default", onClick }: { label: string; value: string | number; icon: ReactNode; tone?: "default" | "success" | "warning" | "danger"; onClick?: () => void }) {
  const tones = { default: "bg-secondary text-primary", success: "bg-success-soft text-success", warning: "bg-warning-soft text-warning-foreground", danger: "bg-danger-soft text-destructive" };
  return (
    <button type="button" onClick={onClick} className="rounded-2xl border bg-card p-4 text-left shadow-card transition hover:border-primary hover:-translate-y-0.5">
      <div className={`mb-3 grid h-9 w-9 place-items-center rounded-lg ${tones[tone]}`}>{icon}</div>
      <div className="font-mono text-2xl font-semibold">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </button>
  );
}
