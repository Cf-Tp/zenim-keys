import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

function randomToken(prefix: string, len = 24) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let out = "";
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  for (let i = 0; i < len; i++) out += chars[buf[i] % chars.length];
  return `${prefix}-${out}`;
}

// Public: load project info by token (no secrets exposed)
export const getProjectByToken = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().min(1).max(64) }).parse(d))
  .handler(async ({ data }) => {
    const { data: p, error } = await supabaseAdmin
      .from("projects")
      .select("id, name, token, linkvertise_url, checkpoint_hours")
      .eq("token", data.token)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!p) throw new Error("Project not found");
    return p;
  });

// Public: start a checkpoint session
export const startCheckpoint = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().min(1).max(64) }).parse(d))
  .handler(async ({ data }) => {
    const { data: p } = await supabaseAdmin.from("projects").select("id, linkvertise_url").eq("token", data.token).maybeSingle();
    if (!p) throw new Error("Project not found");
    if (!p.linkvertise_url) throw new Error("This project has no checkpoint configured");
    const session_token = randomToken("CP");
    const { error } = await supabaseAdmin.from("checkpoint_sessions").insert({
      project_id: p.id, session_token,
    });
    if (error) throw new Error(error.message);
    return { session_token, linkvertise_url: p.linkvertise_url };
  });

// Public: poll session status / claim the key
export const checkSession = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ session_token: z.string().min(1).max(64) }).parse(d))
  .handler(async ({ data }) => {
    const { data: s } = await supabaseAdmin.from("checkpoint_sessions")
      .select("id, project_id, completed, generated_key_id, expires_at")
      .eq("session_token", data.session_token).maybeSingle();
    if (!s) return { status: "missing" as const };
    if (new Date(s.expires_at) < new Date()) return { status: "expired" as const };
    if (!s.completed) return { status: "pending" as const };
    if (s.generated_key_id) {
      const { data: k } = await supabaseAdmin.from("keys").select("key_value, expires_at").eq("id", s.generated_key_id).maybeSingle();
      if (k) return { status: "ready" as const, key: k.key_value, expires_at: k.expires_at };
    }
    // Generate key now
    const { data: proj } = await supabaseAdmin.from("projects").select("checkpoint_hours").eq("id", s.project_id).maybeSingle();
    const hours = proj?.checkpoint_hours ?? 12;
    const key_value = randomToken("KEY", 24).replace("CP-", "KEY-");
    const expires_at = new Date(Date.now() + hours * 3600_000).toISOString();
    const { data: newKey, error: ke } = await supabaseAdmin.from("keys").insert({
      project_id: s.project_id, key_value, source: "checkpoint", expires_at,
    }).select().single();
    if (ke) throw new Error(ke.message);
    await supabaseAdmin.from("checkpoint_sessions").update({ generated_key_id: newKey.id }).eq("id", s.id);
    return { status: "ready" as const, key: newKey.key_value, expires_at: newKey.expires_at };
  });
