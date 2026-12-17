import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand font-mono text-sm text-primary-foreground">ST</span>
      <span className="text-lg">SelfTest</span>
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
    <header className="border-b bg-card">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Logo />
        <div className="flex items-center gap-3">{right}<button type="button" onClick={logout} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-accent" aria-label="Log out"><LogOut className="h-4 w-4" /><span className="hidden sm:inline">Logout</span></button><ThemeToggle /></div>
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
