import { Link, useRouterState } from "@tanstack/react-router";
import { Eye } from "lucide-react";

const tabs = [
  { to: "/", label: "Landing" },
  { to: "/admin", label: "Admin" },
  { to: "/teacher", label: "Teacher" },
  { to: "/student", label: "Student" },
] as const;

export function DemoBar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path.startsWith("/exam")) return null; // Safe Mode: no navigation
  return (
    <div className="sticky top-0 z-50 bg-ink text-ink-foreground">
      <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto px-4 py-2 text-xs">
        <span className="flex shrink-0 items-center gap-1.5 opacity-70"><Eye className="h-3.5 w-3.5" /> Demo — preview as:</span>
        {tabs.map((t) => (
          <Link key={t.to} to={t.to}
            className="shrink-0 rounded-full px-3 py-1 font-medium opacity-70 transition hover:opacity-100"
            activeOptions={{ exact: true }}
            activeProps={{ className: "bg-primary !opacity-100" }}>
            {t.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
