import { Link, NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  Network,
  Activity,
  BarChart3,
  Settings,
  Zap,
  Sparkles,
  UserCheck,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

const nav = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Projects", url: "/projects", icon: FolderKanban },
  { title: "Architecture", url: "/architecture", icon: Network },
  { title: "Activity", url: "/activity", icon: Activity },
  { title: "Analytics", url: "/analytics", icon: BarChart3 },
];

const secondary = [
  { title: "Leader Console", url: "/leader-console", icon: UserCheck },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { pathname } = useLocation();
  const isActive = (p: string) => pathname === p || pathname.startsWith(p + "/");
  const { user } = useAuth();

  // Check if current user is an Owner or Admin
  let isLeader = false;
  try {
    const saved = localStorage.getItem("om_settings_members");
    if (saved && user?.email) {
      const list = JSON.parse(saved);
      const current = list.find((m: any) => m.email.toLowerCase() === user.email.toLowerCase());
      if (current) {
        isLeader = current.role === "Owner" || current.role === "Admin";
      } else {
        // Default to true for user sravanthi@opsmind.io or similar
        isLeader = user.email.toLowerCase() === "sravanthi@opsmind.io";
      }
    } else {
      isLeader = true;
    }
  } catch (e) {
    isLeader = true;
  }

  const visibleSecondary = secondary.filter((item) => {
    if (item.url === "/leader-console") return isLeader;
    return true;
  });

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border h-14 px-3 flex items-center justify-center">
        <Link to="/" className="w-full flex justify-center hover:opacity-80 transition-opacity">
          {collapsed ? <Logo withText={false} /> : <Logo />}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 py-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-muted-foreground/60 px-2">
            Platform
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                    className={cn(
                      "h-9 transition-colors",
                      isActive(item.url) &&
                        "bg-sidebar-accent text-foreground border-l-2 border-primary rounded-l-none"
                    )}
                  >
                    <NavLink to={item.url}>
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span className="text-sm">{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-6">
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-muted-foreground/60 px-2">
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleSecondary.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                    className={cn("h-9", isActive(item.url) && "bg-sidebar-accent text-foreground")}
                  >
                    <NavLink to={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span className="text-sm">{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        {!collapsed && (
          <div className="rounded-md border border-sidebar-border bg-sidebar-accent/40 p-3 relative overflow-hidden">
            <div className="absolute -top-8 -right-8 w-24 h-24 bg-gradient-glow opacity-60" />
            <div className="relative">
              <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                AI Assistant
              </div>
              <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
                Operational insights powered by your event stream.
              </p>
              <span className="inline-flex items-center gap-1 mt-2 text-[10px] text-primary font-mono">
                <Zap className="w-3 h-3" /> COMING SOON
              </span>
            </div>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
