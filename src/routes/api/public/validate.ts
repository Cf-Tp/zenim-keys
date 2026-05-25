import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    },
  });
}

export const Route = createFileRoute("/api/public/validate")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const token = url.searchParams.get("token");
        const key = url.searchParams.get("key");
        if (!token || !key) return json({ valid: false, reason: "Missing token or key" }, 400);

        const { data: project } = await supabaseAdmin
          .from("projects").select("id").eq("token", token).maybeSingle();
        if (!project) return json({ valid: false, reason: "Invalid token" }, 404);

        const { data: row } = await supabaseAdmin
          .from("keys")
          .select("id, expires_at, revoked, label")
          .eq("project_id", project.id)
          .eq("key_value", key)
          .maybeSingle();

        if (!row) return json({ valid: false, reason: "Invalid key" }, 200);
        if (row.revoked) return json({ valid: false, reason: "Key revoked" });
        if (row.expires_at && new Date(row.expires_at) < new Date())
          return json({ valid: false, reason: "Key expired" });

        return json({ valid: true, user: row.label || "User", expires_at: row.expires_at });
      },
    },
  },
});
