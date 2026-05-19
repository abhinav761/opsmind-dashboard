import { DashboardLayout } from "@/components/app/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Copy, Key, Plus, Trash2 } from "lucide-react";

const tokens = [
  { name: "ci-pipeline", prefix: "om_live_a4f8…c12", scope: "deploy:write", lastUsed: "2m ago" },
  { name: "grafana-export", prefix: "om_live_9c01…d3f", scope: "metrics:read", lastUsed: "1h ago" },
  { name: "dev-laptop", prefix: "om_dev_77b2…91a", scope: "*", lastUsed: "3d ago" },
];

export default function Settings() {
  return (
    <DashboardLayout title="Settings" subtitle="Manage profile, team, notifications, and API access">
      <div className="grid grid-cols-12 gap-4">
        <nav className="col-span-12 lg:col-span-3 space-y-1 sticky top-20">
          {["Profile", "Team", "Notifications", "API tokens", "Billing"].map((s, i) => (
            <a key={s} href={`#${s.toLowerCase().replace(" ", "-")}`}
              className={`block px-3 py-2 rounded-md text-sm transition-colors ${i === 0 ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"}`}>
              {s}
            </a>
          ))}
        </nav>

        <div className="col-span-12 lg:col-span-9 space-y-6">
          {/* Profile */}
          <Section id="profile" title="Profile" desc="Your public identity in OpsMind">
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Display name" defaultValue="Anton Lin" />
              <Field label="Email" defaultValue="anton@opsmind.io" type="email" />
              <Field label="Role" defaultValue="Engineering lead" />
              <Field label="Timezone" defaultValue="UTC−5 / America/New_York" />
            </div>
            <div className="flex justify-end mt-4">
              <Button size="sm" className="bg-gradient-primary text-primary-foreground">Save changes</Button>
            </div>
          </Section>

          <Section id="notifications" title="Notifications" desc="Choose which events reach you">
            <div className="divide-y divide-border/50">
              {[
                { t: "Sev1 incidents", d: "Immediate page", on: true },
                { t: "Deploy failures", d: "Within 1 minute", on: true },
                { t: "Anomaly alerts", d: "AI-detected unusual patterns", on: false },
                { t: "Weekly digest", d: "Engineering summary email", on: true },
              ].map((row) => (
                <div key={row.t} className="flex items-center justify-between py-4">
                  <div>
                    <p className="text-sm font-medium">{row.t}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{row.d}</p>
                  </div>
                  <Switch defaultChecked={row.on} />
                </div>
              ))}
            </div>
          </Section>

          <Section id="api-tokens" title="API tokens" desc="For CI integrations & programmatic access"
            action={<Button size="sm" variant="outline" className="h-8"><Plus className="w-3.5 h-3.5 mr-1.5" />New token</Button>}>
            <div className="space-y-2">
              {tokens.map((t) => (
                <div key={t.name} className="flex items-center gap-4 p-3 border border-border rounded-md hover:bg-muted/30 transition-colors">
                  <div className="w-8 h-8 rounded-md border border-border bg-muted/30 grid place-items-center">
                    <Key className="w-3.5 h-3.5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{t.name}</span>
                      <Badge variant="outline" className="text-[10px] font-mono">{t.scope}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground font-mono mt-0.5">{t.prefix}</div>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono">used {t.lastUsed}</span>
                  <Button variant="ghost" size="icon" className="h-8 w-8"><Copy className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </DashboardLayout>
  );
}

function Section({ id, title, desc, action, children }: { id: string; title: string; desc: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="card-surface rounded-lg p-6">
      <header className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h3 className="font-display font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

function Field({ label, defaultValue, type = "text" }: { label: string; defaultValue?: string; type?: string }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input defaultValue={defaultValue} type={type} className="bg-muted/30 border-border" />
    </div>
  );
}
