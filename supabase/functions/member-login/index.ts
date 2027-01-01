import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const jsonResponse = (data: object, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const { user_id, password } = await req.json();

    if (
      typeof user_id !== "string" ||
      typeof password !== "string" ||
      !user_id.trim() ||
      !password
    ) {
      return jsonResponse(
        { error: "User ID and password are required." },
        400
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");

    const publishableKey =
      Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ||
      Deno.env.get("SUPABASE_ANON_KEY");

    const serviceRoleKey = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY"
    );

    if (!supabaseUrl || !publishableKey || !serviceRoleKey) {
      console.error("SERVER_CONFIGURATION_ERROR");

      return jsonResponse(
        { error: "Server configuration is incomplete." },
        500
      );
    }

    // ADMIN CLIENT
    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    // FIND MEMBER
    const { data: profile, error: profileError } =
      await adminClient
        .from("profiles")
        .select("id")
        .eq("user_id", user_id.trim().toUpperCase())
        .eq("role", "member")
        .maybeSingle();

    if (profileError || !profile) {
      console.error("PROFILE_LOOKUP_FAILED:", profileError?.message);

      return jsonResponse(
        { error: "Invalid User ID or password." },
        401
      );
    }

    // GET MEMBER EMAIL
    const { data: authUser, error: userError } =
      await adminClient.auth.admin.getUserById(profile.id);

    if (userError || !authUser.user?.email) {
      console.error("AUTH_USER_LOOKUP_FAILED:", userError?.message);

      return jsonResponse(
        { error: "Invalid User ID or password." },
        401
      );
    }

    // AUTHENTICATE MEMBER
    const authClient = createClient(
      supabaseUrl,
      publishableKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { data, error } =
      await authClient.auth.signInWithPassword({
        email: authUser.user.email,
        password,
      });

    if (error || !data.session) {
      console.error("PASSWORD_AUTH_FAILED:", error?.message);

      return jsonResponse(
        { error: "Invalid User ID or password." },
        401
      );
    }

    console.log("PASSWORD_AUTH_SUCCESS");

    return jsonResponse({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_in: data.session.expires_in,
      token_type: data.session.token_type,
      user: data.user,
    });

  } catch (error) {
    console.error(
      "MEMBER_LOGIN_ERROR:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return jsonResponse(
      { error: "Unable to process login." },
      500
    );
  }
});