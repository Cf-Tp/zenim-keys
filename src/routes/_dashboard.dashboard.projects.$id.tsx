import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { ArrowLeft, Copy, Plus, Trash2, Ban } from "lucide-react";
import { toast } from "sonner";
import { getProject, updateProject, deleteProject, createKey, revokeKey, deleteKey } from "@/lib/keys.functions";

export const Route = createFileRoute("/_dashboard/dashboard/projects/$id")({
  component: ProjectDetail,
  head: () => ({ meta: [{ title: "Project — Zenim Keys" }] }),
});

function ProjectDetail() {
  const { id } = Route.useParams();
  const fGet = useServerFn(getProject);
  const fUpdate = useServerFn(updateProject);
  const fDelete = useServerFn(deleteProject);
  const fCreateKey = useServerFn(createKey);
  const fRevoke = useServerFn(revokeKey);
  const fDeleteKey = useServerFn(deleteKey);

  const [project, setProject] = useState<any>(null);
  const [keys, setKeys] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [lv, setLv] = useState("");
  const [hours, setHours] = useState(12);
  const [openKey, setOpenKey] = useState(false);
  const [keyLabel, setKeyLabel] = useState("");
  const [keyHours, setKeyHours] = useState<number | "">("");

  async function refresh() {
    try {
      const r = await fGet({ data: { id } });
      setProject(r.project); setKeys(r.keys);
      setName(r.project.name); setLv(r.project.linkvertise_url || ""); setHours(r.project.checkpoint_hours);
    } catch (e: any) { toast.error(e.message); }
  }
  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, [id]);

  if (!project) return <div className="text-muted-foreground">Loading...</div>;

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const getKeyUrl = `${origin}/get-key/${project.token}`;
  const apiUrl = `${origin}/api/public/validate`;
  const callbackUrl = `${origin}/api/public/checkpoint/complete?s=SESSION_TOKEN`;

  function copy(t: string) { navigator.clipboard.writeText(t); toast.success("Copied"); }

  async function save() {
    try {
      await fUpdate({ data: { id, name, linkvertise_url: lv, checkpoint_hours: hours } });
      toast.success("Saved"); refresh();
    } catch (e: any) { toast.error(e.message); }
  }
  async function remove() {
    if (!confirm("Delete this project and all its keys?")) return;
    await fDelete({ data: { id } });
    toast.success("Deleted");
    window.location.href = "/dashboard";
  }
  async function makeKey(e: React.FormEvent) {
    e.preventDefault();
    try {
      await fCreateKey({ data: { project_id: id, label: keyLabel || undefined, duration_hours: keyHours === "" ? undefined : Number(keyHours) } });
      toast.success("Key created");
      setOpenKey(false); setKeyLabel(""); setKeyHours(""); refresh();
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <div className="space-y-8">
      <Link to="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" /> All projects
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
          <p className="mt-1 font-mono text-sm text-muted-foreground">{project.token}</p>
        </div>
        <Button variant="destructive" size="sm" onClick={remove}><Trash2 className="mr-2 h-4 w-4" /> Delete</Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card/60 p-5 space-y-3">
          <h3 className="font-semibold">Public links</h3>
          <Row label="Get-key page" value={getKeyUrl} onCopy={() => copy(getKeyUrl)} />
          <Row label="Validate API" value={`${apiUrl}?token=${project.token}&key=KEY`} onCopy={() => copy(apiUrl)} />
          <Row label="Linkvertise return URL" value={callbackUrl} onCopy={() => copy(callbackUrl)} />
          <p className="text-xs text-muted-foreground">When setting up your Linkvertise destination, append <code className="font-mono">?s=SESSION_TOKEN</code> — we pass it through automatically.</p>
        </div>

        <div className="rounded-xl border border-border bg-card/60 p-5 space-y-3">
          <h3 className="font-semibold">Settings</h3>
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Linkvertise URL</Label>
            <Input type="url" value={lv} onChange={(e) => setLv(e.target.value)} placeholder="https://linkvertise.com/..." />
          </div>
          <div className="space-y-2">
            <Label>Checkpoint key duration (hours)</Label>
            <Input type="number" min={1} max={720} value={hours} onChange={(e) => setHours(parseInt(e.target.value) || 12)} />
          </div>
          <Button onClick={save}>Save</Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card/60 p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Keys ({keys.length})</h3>
          <Dialog open={openKey} onOpenChange={setOpenKey}>
            <DialogTrigger asChild><Button size="sm"><Plus className="mr-2 h-4 w-4" /> New key</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create key</DialogTitle></DialogHeader>
              <form onSubmit={makeKey} className="space-y-4">
                <div className="space-y-2">
                  <Label>Label (optional)</Label>
                  <Input value={keyLabel} onChange={(e) => setKeyLabel(e.target.value)} placeholder="e.g. customer@email.com or Lifetime" />
                </div>
                <div className="space-y-2">
                  <Label>Duration in hours (empty = lifetime)</Label>
                  <Input type="number" min={1} max={8760} value={keyHours} onChange={(e) => setKeyHours(e.target.value === "" ? "" : parseInt(e.target.value))} />
                </div>
                <DialogFooter><Button type="submit">Create</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <div className="mt-4 space-y-2">
          {keys.length === 0 && <p className="text-sm text-muted-foreground">No keys yet.</p>}
          {keys.map((k) => {
            const expired = k.expires_at && new Date(k.expires_at) < new Date();
            const status = k.revoked ? "Revoked" : expired ? "Expired" : "Active";
            const color = k.revoked || expired ? "text-destructive" : "text-primary";
            return (
              <div key={k.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background/40 px-3 py-2">
                <div className="min-w-0">
                  <p className="font-mono text-sm truncate">{k.key_value}</p>
                  <p className="text-xs text-muted-foreground">
                    {k.label || "—"} • {k.source} • <span className={color}>{status}</span> • {k.expires_at ? `expires ${new Date(k.expires_at).toLocaleString()}` : "lifetime"}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => copy(k.key_value)}><Copy className="h-3.5 w-3.5" /></Button>
                  {!k.revoked && <Button size="sm" variant="ghost" onClick={async () => { await fRevoke({ data: { id: k.id } }); refresh(); }}><Ban className="h-3.5 w-3.5" /></Button>}
                  <Button size="sm" variant="ghost" onClick={async () => { if (confirm("Delete key?")) { await fDeleteKey({ data: { id: k.id } }); refresh(); } }}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, onCopy }: { label: string; value: string; onCopy: () => void }) {
  return (
    <div>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="mt-1 flex items-center gap-2">
        <code className="flex-1 truncate rounded bg-background/60 px-2 py-1.5 font-mono text-xs">{value}</code>
        <Button size="sm" variant="ghost" onClick={onCopy}><Copy className="h-3.5 w-3.5" /></Button>
      </div>
    </div>
  );
}
