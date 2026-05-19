import { DashboardLayout } from "@/components/app/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { projects } from "@/lib/mock";
import { ArrowUpRight, FolderKanban, Plus } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function Projects() {
  return (
    <DashboardLayout
      title="Projects"
      subtitle="Workspaces for your services, environments, and deploys"
      actions={<Button size="sm" className="h-8 bg-gradient-primary text-primary-foreground"><Plus className="w-3.5 h-3.5 mr-1.5" />New project</Button>}
    >
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((p, i) => (
          <div key={p.id} className="card-surface rounded-lg p-5 group hover:border-primary/30 transition-colors relative overflow-hidden animate-in-up" style={{ animationDelay: `${i * 60}ms` }}>
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-md bg-muted/40 border border-border grid place-items-center">
                <FolderKanban className="w-4 h-4 text-primary" />
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
            </div>
            <h3 className="font-display font-semibold">{p.name}</h3>
            <p className="text-xs text-muted-foreground mt-1 font-mono">/{p.slug}</p>
            <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{p.description}</p>

            <div className="flex items-center gap-1.5 mt-4 flex-wrap">
              {p.env.map((e) => (
                <Badge key={e} variant="outline" className="text-[10px] uppercase font-mono">{e}</Badge>
              ))}
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-muted-foreground">Health score</span>
                <span className="font-mono font-semibold">{p.health}%</span>
              </div>
              <Progress value={p.health} className="h-1.5" />
            </div>

            <div className="mt-5 pt-4 border-t border-border grid grid-cols-2 gap-3 text-center">
              <div>
                <div className="font-display text-xl font-bold">{p.services}</div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">Services</div>
              </div>
              <div>
                <div className="font-display text-xl font-bold text-primary">{p.deploysWeek}</div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">Deploys / wk</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
