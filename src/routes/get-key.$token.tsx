import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Key, Copy, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { getProjectByToken, startCheckpoint, checkSession } from "@/lib/checkpoint.functions";

export const Route = createFileRoute("/get-key/$token")({
  component: GetKey,
  head: ({ params }) => ({ meta: [{ title: `Get Key — ${params.token}` }] }),
});

function GetKey() {
  const { token } = Route.useParams();
  const fGet = useServerFn(getProjectByToken);
  const fStart = useServerFn(startCheckpoint);
  const fCheck = useServerFn(checkSession);

  const [project, setProject] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<string | null>(null);
  const [stage, setStage] = useState<"idle" | "waiting" | "ready">("idle");
  const [resultKey, setResultKey] = useState<string | null>(null);
  const [expires, setExpires] = useState<string | null>(null);

  useEffect(() => {
    fGet({ data: { token } }).then(setProject).catch((e: any) => setError(e.message));
    const s = new URLSearchParams(window.location.search).get("s");
    if (s) { setSession(s); setStage("waiting"); }
  }, [token]);

  // Poll session status
  useEffect(() => {
    if (!session || stage === "ready") return;
    const interval = setInterval(async () => {
      try {
        const r = await fCheck({ data: { session_token: session } });
        if (r.status === "ready") {
          setResultKey(r.key); setExpires(r.expires_at ?? null); setStage("ready");
        } else if (r.status === "expired" || r.status === "missing") {
          setError("Session expired. Please start again.");
          setStage("idle"); setSession(null);
        }
      } catch {}
    }, 2500);
    return () => clearInterval(interval);
  }, [session, stage]);

  async function start() {
    try {
      const r = await fStart({ data: { token } });
      setSession(r.session_token); setStage("waiting");
      // Inject session token into linkvertise URL if it has a placeholder, otherwise just navigate
      window.location.href = r.linkvertise_url;
    } catch (e: any) { toast.error(e.message); }
  }

  function copy(t: string) { navigator.clipboard.writeText(t); toast.success("Key copied!"); }

  if (error) return <Center><p className="text-destructive">{error}</p></Center>;
  if (!project) return <Center><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></Center>;

  return (
    <Center>
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl" style={{ background: "var(--gradient-primary)" }}>
            <Key className="h-6 w-6 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Complete the checkpoint to receive a {project.checkpoint_hours}h key.</p>
        </div>

        <div className="rounded-2xl border border-border bg-card/70 p-6 backdrop-blur">
          {stage === "idle" && (
            <Button onClick={start} className="w-full" size="lg" style={{ boxShadow: "var(--shadow-glow)" }}>
              Start checkpoint
            </Button>
          )}
          {stage === "waiting" && (
            <div className="text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
              <p className="mt-4 font-medium">Waiting for checkpoint...</p>
              <p className="mt-1 text-sm text-muted-foreground">After finishing Linkvertise, come back to this page — your key will appear automatically.</p>
            </div>
          )}
          {stage === "ready" && resultKey && (
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
              <p className="mt-4 font-semibold">Your key is ready!</p>
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-background/60 p-3">
                <code className="flex-1 truncate font-mono text-sm">{resultKey}</code>
                <Button size="sm" onClick={() => copy(resultKey)}><Copy className="h-4 w-4" /></Button>
              </div>
              {expires && <p className="mt-3 text-xs text-muted-foreground">Expires {new Date(expires).toLocaleString()}</p>}
            </div>
          )}
        </div>
      </div>
    </Center>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center px-4">{children}</div>;
}
