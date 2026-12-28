import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type Role = "student" | "teacher" | "admin";

async function hasRole(user: any, expectedRole: Role) {
  if (!user) return false;
  // profiles.role is updated in the same approval transaction. Prefer it over
  // app_metadata, which may be stale in an already-issued auth token.
  const { data, error } = await (supabase as any)
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  const resolvedRole = !error ? data?.role || user.app_metadata?.role : user.app_metadata?.role;
  return resolvedRole === expectedRole;
}

export function AuthGate({ role, children }: { role: Role; children: ReactNode }) {
  const navigate = useNavigate();
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession();
      const user = data.session?.user;
      const permitted = !error && await hasRole(user, role);
      if (!active) return;
      setAllowed(permitted);
      setChecking(false);
      if (!permitted) await navigate({ to: "/" });
    };
    void checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer the profile lookup until after Supabase finishes its auth callback.
      void Promise.resolve().then(async () => {
        const permitted = await hasRole(session?.user, role);
        if (!active) return;
        setAllowed(permitted);
        if (!permitted) void navigate({ to: "/" });
      });
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [navigate, role]);

  if (checking) return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Checking your account...</div>;
  if (!allowed) return null;
  return <>{children}</>;
}
