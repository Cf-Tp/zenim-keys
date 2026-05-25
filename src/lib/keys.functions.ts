import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

function randomToken(prefix: string, len = 16) {
  const chars = "ABCDEF0123456789";
  let out = "";
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  for (let i = 0; i < len; i++) out += chars[buf[i] % chars.length];
  return `${prefix}-${out}`;
}

export const createProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    name: z.string().min(1).max(80),
    linkvertise_url: z.string().url().optional().or(z.literal("")),
    checkpoint_hours: z.number().int().min(1).max(720).default(12),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const token = randomToken("ZNM");
    const { data: row, error } = await supabase.from("projects").insert({
      owner_id: userId,
      name: data.name,
      token,
      linkvertise_url: data.linkvertise_url || null,
      checkpoint_hours: data.checkpoint_hours,
    }).select().single();
    if (error) throw new Error(error.message);
    return row;
  });

export const updateProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid(),
    name: z.string().min(1).max(80),
    linkvertise_url: z.string().url().optional().or(z.literal("")),
    checkpoint_hours: z.number().int().min(1).max(720),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { error } = await supabase.from("projects").update({
      name: data.name,
      linkvertise_url: data.linkvertise_url || null,
      checkpoint_hours: data.checkpoint_hours,
    }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("projects").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("projects").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const getProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: project, error } = await context.supabase.from("projects").select("*").eq("id", data.id).single();
    if (error) throw new Error(error.message);
    const { data: keys } = await context.supabase.from("keys").select("*").eq("project_id", data.id).order("created_at", { ascending: false });
    return { project, keys: keys ?? [] };
  });

export const createKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    project_id: z.string().uuid(),
    label: z.string().max(80).optional(),
    duration_hours: z.number().int().min(1).max(8760).optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // Verify ownership via RLS-protected select
    const { data: proj, error: pErr } = await supabase.from("projects").select("id").eq("id", data.project_id).single();
    if (pErr || !proj) throw new Error("Project not found");
    const key = randomToken("KEY", 24);
    const expires_at = data.duration_hours ? new Date(Date.now() + data.duration_hours * 3600_000).toISOString() : null;
    const { data: row, error } = await supabaseAdmin.from("keys").insert({
      project_id: data.project_id,
      key_value: key,
      label: data.label || null,
      source: "admin",
      expires_at,
      created_by: userId,
    }).select().single();
    if (error) throw new Error(error.message);
    return row;
  });

export const revokeKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("keys").update({ revoked: true }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("keys").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
