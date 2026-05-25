import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { createProject, listProjects } from "@/lib/keys.functions";

export const Route = createFileRoute("/_dashboard/dashboard/")({
  component: ProjectsPage,
  head: () => ({ meta: [{ title: "Projects — Zenim Keys" }] }),
});

function ProjectsPage() {
  const list = useServerFn(listProjects);
  const create = useServerFn(createProject);
  const [projects, setProjects] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [lv, setLv] = useState("");
  const [hours, setHours] = useState(12);
  const [loading, setLoading] = useState(false);

  async function refresh() {
    try { setProjects(await list()); } catch (e: any) { /* ignore on first render */ }
  }
  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await create({ data: { name, linkvertise_url: lv, checkpoint_hours: hours } });
      toast.success("Project created");
      setOpen(false); setName(""); setLv(""); setHours(12);
      refresh();
    } catch (err: any) { toast.error(err.message); }
    finally { setLoading(false); }
  }

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">Each project has its own token, checkpoint URL, and keys.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> New project</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create project</DialogTitle></DialogHeader>
            <form onSubmit={onCreate} className="space-y-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="My Script" />
              </div>
              <div className="space-y-2">
                <Label>Linkvertise URL (optional)</Label>
                <Input type="url" value={lv} onChange={(e) => setLv(e.target.value)} placeholder="https://linkvertise.com/..." />
                <p className="text-xs text-muted-foreground">Configure your Linkvertise final-destination to: <code className="font-mono">https://[your-site]/api/public/checkpoint/complete?s=SESSION</code> (we replace SESSION automatically).</p>
              </div>
              <div className="space-y-2">
                <Label>Checkpoint key duration (hours)</Label>
                <Input type="number" min={1} max={720} value={hours} onChange={(e) => setHours(parseInt(e.target.value) || 12)} />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={loading}>{loading ? "Creating..." : "Create"}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.length === 0 && (
          <div className="col-span-full rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
            No projects yet. Create your first one.
          </div>
        )}
        {projects.map((p) => (
          <Link key={p.id} to="/dashboard/projects/$id" params={{ id: p.id }} className="group rounded-xl border border-border bg-card/60 p-5 transition hover:border-primary/60 hover:bg-card">
            <div className="flex items-start justify-between">
              <h3 className="font-semibold">{p.name}</h3>
              <ExternalLink className="h-4 w-4 text-muted-foreground transition group-hover:text-primary" />
            </div>
            <p className="mt-3 font-mono text-xs text-muted-foreground break-all">{p.token}</p>
            <p className="mt-2 text-xs text-muted-foreground">Checkpoint: {p.checkpoint_hours}h • {p.linkvertise_url ? "Linkvertise set" : "No checkpoint"}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
