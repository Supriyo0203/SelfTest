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
    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession();
      const user = data.session?.user;
      const actualRole = user?.app_metadata?.role;
      if (!active) return;
      if (error || !user || actualRole !== role) {
        setAllowed(false);
        setChecking(false);
        await navigate({ to: "/" });
        return;
      }
      setAllowed(true);
      setChecking(false);
    };
    void checkSession();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const actualRole = session?.user.app_metadata?.role;
      if (!session || actualRole !== role) {
        setAllowed(false);
        void navigate({ to: "/" });
      } else {
        setAllowed(true);
      }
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
