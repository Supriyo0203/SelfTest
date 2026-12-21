import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceRoleKey) return json({ error: "Server service-role secret is not configured." }, 500);

  const authorization = req.headers.get("Authorization");
  if (!authorization) return json({ error: "Authentication required." }, 401);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) return json({ error: "Invalid or expired session." }, 401);

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: actor, error: actorError } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();
  if (actorError || actor?.role !== "admin") return json({ error: "Admin permission required." }, 403);

  let body: { userId?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }
  const userId = body.userId;
  if (!userId || typeof userId !== "string") return json({ error: "A valid userId is required." }, 400);
  if (userId === authData.user.id) return json({ error: "You cannot delete your own admin account." }, 400);

  const { data: target, error: targetError } = await adminClient
    .from("profiles")
    .select("id, role")
    .eq("id", userId)
    .maybeSingle();
  if (targetError) return json({ error: targetError.message }, 500);
  if (!target || target.role !== "teacher") return json({ error: "Only an existing teacher account can be deleted here." }, 404);

  // Remove the application profile first so the teacher immediately fails the
  // application's profile/role authorization check, then remove Auth access.
  const { error: profileError } = await adminClient.from("profiles").delete().eq("id", userId);
  if (profileError) return json({ error: "Could not remove teacher profile: " + profileError.message }, 500);

  const { error: requestError } = await adminClient
    .from("teacher_requests")
    .delete()
    .eq("auth_user_id", userId);
  if (requestError) return json({ error: "Profile was removed, but teacher request cleanup failed: " + requestError.message }, 500);

  const { error: deleteAuthError } = await adminClient.auth.admin.deleteUser(userId);
  if (deleteAuthError) {
    return json({ error: "Profile was removed and access is blocked, but Auth account deletion failed: " + deleteAuthError.message }, 500);
  }

  return json({ success: true, deletedUserId: userId });
});
