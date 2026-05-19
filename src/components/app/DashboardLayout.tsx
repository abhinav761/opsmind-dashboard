import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { Bell, Search, Command } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Props {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function DashboardLayout({ children, title, subtitle, actions }: Props) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 border-b border-border flex items-center px-4 gap-3 sticky top-0 z-30 bg-background/80 backdrop-blur-xl">
            <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
            <div className="hidden md:flex items-center gap-2 ml-2 text-xs text-muted-foreground font-mono">
              <span className="pulse-dot inline-block w-1.5 h-1.5 rounded-full bg-primary text-primary" />
              <span>all systems operational</span>
            </div>
            <div className="flex-1 max-w-md mx-auto hidden lg:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input placeholder="Search services, deploys, logs..." className="pl-9 pr-12 h-8 bg-muted/40 border-border text-sm" />
                <kbd className="absolute right-2 top-1/2 -translate-y-1/2 hidden md:inline-flex items-center gap-0.5 text-[10px] font-mono text-muted-foreground border border-border rounded px-1.5 py-0.5">
                  <Command className="w-2.5 h-2.5" />K
                </kbd>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground relative">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-destructive" />
            </Button>
            <div className="w-8 h-8 rounded-full bg-gradient-primary grid place-items-center text-[11px] font-bold text-primary-foreground">
              AL
            </div>
          </header>

          <main className="flex-1 overflow-auto">
            {(title || actions) && (
              <div className="px-6 lg:px-8 pt-8 pb-6 flex items-start justify-between gap-4 flex-wrap">
                <div>
                  {title && <h1 className="font-display text-2xl lg:text-3xl font-bold">{title}</h1>}
                  {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
                </div>
                {actions && <div className="flex items-center gap-2">{actions}</div>}
              </div>
            )}
            <div className="px-6 lg:px-8 pb-12">{children}</div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
