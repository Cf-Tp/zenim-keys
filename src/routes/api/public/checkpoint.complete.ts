import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Linkvertise return URL: /api/public/checkpoint/complete?s=SESSION_TOKEN
// Marks the session as completed and redirects user back to the get-key page.
export const Route = createFileRoute("/api/public/checkpoint/complete")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const session = url.searchParams.get("s");
        if (!session) return new Response("Missing session", { status: 400 });

        const { data: s } = await supabaseAdmin
          .from("checkpoint_sessions")
          .select("id, project_id, expires_at")
          .eq("session_token", session)
          .maybeSingle();
        if (!s) return new Response("Invalid session", { status: 404 });
        if (new Date(s.expires_at) < new Date()) return new Response("Session expired", { status: 410 });

        await supabaseAdmin.from("checkpoint_sessions").update({ completed: true }).eq("id", s.id);

        const { data: p } = await supabaseAdmin.from("projects").select("token").eq("id", s.project_id).maybeSingle();
        const back = `${url.origin}/get-key/${p?.token ?? ""}?s=${session}`;
        return Response.redirect(back, 302);
      },
    },
  },
});
