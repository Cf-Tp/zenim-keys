import { createFileRoute, Link } from "@tanstack/react-router";
import { Key, Shield, Zap, Link2 } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Zenim Keys — Secure Script Key System" },
      { name: "description", content: "Protect your scripts with a fast, secure key system. Linkvertise checkpoints, custom keys, and an instant validation API." },
    ],
  }),
});

function Landing() {
  return (
    <div className="min-h-screen">
      <nav className="border-b border-border/50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: "var(--gradient-primary)" }}>
              <Key className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-semibold tracking-tight">ZENIM KEYS</span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/auth" className="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground">Sign in</Link>
            <Link to="/auth" className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90">Get started</Link>
          </div>
        </div>
      </nav>

      <section className="mx-auto max-w-5xl px-6 pt-24 pb-16 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/50 px-3 py-1 text-xs text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" style={{ boxShadow: "var(--shadow-glow)" }}></span>
          Built for script developers
        </div>
        <h1 className="mt-6 text-5xl font-bold tracking-tight md:text-7xl">
          A key system that <span style={{ backgroundImage: "var(--gradient-primary)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>actually protects</span> your scripts.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Generate keys via Linkvertise checkpoints, hand out custom keys with any duration you want, and validate them from your Lua loader in a single HTTP call.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link to="/auth" className="rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90" style={{ boxShadow: "var(--shadow-glow)" }}>
            Open dashboard
          </Link>
          <a href="#api" className="rounded-lg border border-border px-6 py-3 font-medium hover:bg-card">View API</a>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-6 pb-16 md:grid-cols-3">
        {[
          { icon: Link2, title: "Linkvertise checkpoints", desc: "Users complete your monetized link, get a 12h key automatically." },
          { icon: Shield, title: "Custom keys", desc: "Create keys with any name, label, and expiration. Revoke anytime." },
          { icon: Zap, title: "One-call validation", desc: "Your loader hits /api/public/validate — get back valid: true/false." },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-xl border border-border bg-card/50 p-6">
            <Icon className="h-5 w-5 text-primary" />
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
          </div>
        ))}
      </section>

      <section id="api" className="mx-auto max-w-5xl px-6 pb-24">
        <div className="rounded-xl border border-border bg-card/70 p-6">
          <h2 className="text-lg font-semibold">Loader example</h2>
          <p className="mt-1 text-sm text-muted-foreground">Drop this in your script. Replace TOKEN with the one shown in your project dashboard.</p>
          <pre className="mt-4 overflow-x-auto rounded-lg bg-background/80 p-4 text-xs leading-relaxed text-foreground/90 font-mono">
{`local TOKEN = "ZNM-XXXXXXXXXXXXXXXX"
local KEY = getgenv().KEY
local API = "https://zenim-keys.lovable.app/api/public/validate"

if not KEY or KEY == "" then warn("[ZENIM] Insert your key") return end
local req = (syn and syn.request) or request or http_request
local ok, res = pcall(function()
  return req({ Url = API .. "?token=" .. TOKEN .. "&key=" .. KEY, Method = "GET" })
end)
if not ok or not res then warn("[ZENIM] Network error") return end
local body = res.Body or res.body or ""
if not body:find('"valid"%s*:%s*true') then
  warn("[ZENIM] " .. (body:match('"reason"%s*:%s*"([^"]+)"') or "Invalid key")) return
end
print("[ZENIM] Welcome!")`}
          </pre>
        </div>
      </section>

      <footer className="border-t border-border/50 py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Zenim Keys
      </footer>
    </div>
  );
}
