import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

type Notice = {
  id: string;
  title: string;
  body: string;
  severity: string;
  channels: Record<string, string>;
  read: boolean;
  created_at: string;
};

const EVAL_EVERY_MS = 60_000;

/** Runs alert-rule evaluation while signed in and shows fired alerts (in-app channel). */
export async function evaluateAlertsNow(workspaceId?: string) {
  if (!workspaceId) return null;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  const res = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/alerts-evaluate`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${data.session.access_token}`,
      },
      body: JSON.stringify({
        workspaceId,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    },
  );
  return res.ok ? res.json() : null;
}

export function AlertInbox() {
  const { user } = useAuth() as { user?: { id: string } | null };
  const [items, setItems] = useState<Notice[]>([]);
  const { current } = useWorkspace();
  const wsId = current?.id;

  useEffect(() => {
    if (!user) return;
    let alive = true;
    void supabase
      .from("notifications")
      .select("id,title,body,severity,channels,read,created_at")
      .order("created_at", { ascending: false })
      .limit(30)
      .then(({ data }) => alive && setItems((data ?? []) as Notice[]));

    const ch = supabase
      .channel(`notifications-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (p) => {
          const n = p.new as Notice;
          const failed = Object.entries(n.channels ?? {}).filter(
            ([, v]) => v.startsWith("failed") || v === "not_configured",
          );
          if (failed.length)
            toast.warning(
              `Delivery problem: ${failed.map(([k, v]) => `${k} ${v.replace(/_/g, " ")}`).join(", ")}`,
              { id: `notice-fail-${n.id}` },
            );
          setItems((prev) => [n, ...prev].slice(0, 30));
          if (n.channels?.in_app) {
            const fn =
              n.severity === "sev1"
                ? toast.error
                : n.severity === "sev2"
                  ? toast.warning
                  : toast.info;
            fn(n.title, { description: n.body, id: `notice-${n.id}` });
          }
        },
      )
      .subscribe();

    void evaluateAlertsNow(wsId);
    const timer = setInterval(
      () => void evaluateAlertsNow(wsId),
      EVAL_EVERY_MS,
    );
    return () => {
      alive = false;
      clearInterval(timer);
      void supabase.removeChannel(ch);
    };
  }, [user, wsId]);

  const inApp = items;
  const unread = inApp.filter((n) => !n.read).length;

  const markAll = async () => {
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("read", false);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Alert notifications"
          className="relative mr-1 h-8 w-8 text-muted-foreground"
        >
          <Zap className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 font-mono text-[9px] text-destructive-foreground">
              {unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-96 border-border bg-card/95 backdrop-blur-md"
      >
        <DropdownMenuLabel className="flex items-center justify-between text-xs">
          <span>Alert notifications</span>
          {unread > 0 && (
            <button
              onClick={markAll}
              className="text-[11px] font-normal text-primary"
            >
              Mark all read
            </button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="max-h-96 overflow-auto">
          {inApp.length === 0 && (
            <p className="p-3 text-xs text-muted-foreground">
              No alerts have fired.
            </p>
          )}
          {inApp.map((n) => (
            <div
              key={n.id}
              className={cn(
                "border-b border-border/40 px-3 py-2",
                !n.read && "bg-primary/5",
              )}
            >
              <div className="flex justify-between gap-2 text-xs font-medium">
                <span
                  className={
                    n.severity === "sev1"
                      ? "text-destructive"
                      : n.severity === "sev2"
                        ? "text-warning"
                        : ""
                  }
                >
                  {n.title}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {new Date(n.created_at).toLocaleTimeString()}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {n.body}
              </p>
              <div className="mt-1 flex flex-wrap gap-x-2 font-mono text-[10px] text-muted-foreground">
                {Object.entries(n.channels ?? {}).map(([k, v]) => (
                  <span
                    key={k}
                    className={
                      v.startsWith("failed") || v === "not_configured"
                        ? "text-warning"
                        : ""
                    }
                  >
                    {k}: {v.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <DropdownMenuSeparator />
        <Link to="/alerts" className="block px-3 py-2 text-xs text-primary">
          Manage alert rules →
        </Link>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
