import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type Role = "student" | "teacher" | "admin";

export function AuthGate({ role, children }: { role: Role; children: ReactNode }) {
  const navigate = useNavigate();
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    let initialized = false;

    // Supabase emits INITIAL_SESSION only after it has finished restoring the
    // persisted browser session. Do not treat an early/null auth event as logout.
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === "INITIAL_SESSION") {
        initialized = true;
      } else if (!initialized) {
        // Wait for storage/session restoration before reacting to auth events.
        return;
      }

      const actualRole = session?.user.app_metadata?.role;
      if (session && actualRole === role) {
        setAllowed(true);
        setChecking(false);
        return;
      }

      // A genuine signed-out state or a session belonging to another role
      // should leave the protected dashboard.
      if (event === "SIGNED_OUT" || (initialized && event === "INITIAL_SESSION")) {
        setAllowed(false);
        setChecking(false);
        void navigate({ to: "/" });
      } else if (session && actualRole !== role) {
        setAllowed(false);
        setChecking(false);
        void navigate({ to: "/" });
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [navigate, role]);

  if (checking) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Restoring your session...</div>;
  }
  if (!allowed) return null;
  return <>{children}</>;
}
