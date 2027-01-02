import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const respond = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  if (req.method !== "POST") return respond(405, { success: false, error: "Method not allowed" });

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) {
      return respond(500, { success: false, error: "Server configuration is incomplete" });
    }

    const authorization = req.headers.get("Authorization");
    if (!authorization) return respond(401, { success: false, error: "Authentication required" });

    const callerClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const adminClient = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: callerData, error: callerError } = await callerClient.auth.getUser();
    if (callerError || !callerData.user) return respond(401, { success: false, error: "Invalid session" });

    const { data: callerProfile, error: callerProfileError } = await adminClient
      .from("profiles").select("role").eq("id", callerData.user.id).maybeSingle();
    if (callerProfileError || callerProfile?.role !== "admin") {
      return respond(403, { success: false, error: "Only an administrator can delete accounts" });
    }

    const body = await req.json();
    const userId = body?.userId;
    if (typeof userId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId) || body?.confirmation !== "DELETE") {
      return respond(400, { success: false, error: "A valid user ID and DELETE confirmation are required" });
    }
    if (userId === callerData.user.id) return respond(403, { success: false, error: "You cannot delete your own admin account" });

    const { data: target, error: targetError } = await adminClient
      .from("profiles").select("id, role").eq("id", userId).maybeSingle();
    if (targetError) return respond(500, { success: false, error: "Could not verify target account" });
    if (!target || (target.role !== "student" && target.role !== "teacher")) {
      return respond(404, { success: false, error: "Only existing student or teacher accounts can be deleted" });
    }

    // Auth deletion invokes configured FK cascades. Restrict/NO ACTION dependencies
    // intentionally block deletion rather than risking unrelated academic records.
    const { error: deletionError } = await adminClient.auth.admin.deleteUser(userId);
    if (deletionError) {
      console.error("Account deletion blocked:", deletionError.message);
      return respond(409, {
        success: false,
        error: "Deletion was blocked by related database records. No account was reported as deleted. Review dependent records and retry.",
      });
    }

    return respond(200, { success: true, message: "Account deleted" });
  } catch (error) {
    console.error("admin-delete-account:", error);
    return respond(500, { success: false, error: "Unexpected server error" });
  }
});
