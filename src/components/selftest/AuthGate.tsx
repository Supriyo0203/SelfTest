import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type Role = "student" | "teacher" | "admin";
const db = supabase as any;

export function AuthGate({ role, children }: { role: Role; children: ReactNode }) {
  const navigate = useNavigate();
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | undefined;

    const denyAccess = async () => {
      if (!active) return;
      setAllowed(false);
      setChecking(false);
      await supabase.auth.signOut({ scope: "local" });
      if (active) await navigate({ to: "/" });
    };

    const checkAccess = async () => {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      const user = userData.user;

      if (userError || !user) {
        await denyAccess();
        return;
      }

      // A JWT role alone is not enough: a deleted profile must immediately lose
      // access even if the user's old Supabase Auth session still exists.
      const { data: profile, error: profileError } = await db
        .from("profiles")
        .select("id, role")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;

      if (profileError || !profile || profile.role !== role) {
        await denyAccess();
        return;
      }

      setAllowed(true);
      setChecking(false);

      // If an admin deletes or changes this profile while the user is online,
      // re-check access and sign out the current device.
      channel = supabase
        .channel(`profile-access-${user.id}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "profiles", filter: `id=eq.${user.id}` },
          () => { void checkAccess(); },
        )
        .subscribe();
    };

    void checkAccess();

    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      setAllowed(false);
      setChecking(true);
      void checkAccess();
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
      if (channel) void supabase.removeChannel(channel);
    };
  }, [navigate, role]);

  if (checking) return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Checking your account...</div>;
  if (!allowed) return null;
  return <>{children}</>;
}
