import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Mail, Trash2, UserPlus } from "lucide-react";

type Member = {
  user_id: string;
  email: string | null;
  role: "admin" | "member";
};
type Invite = {
  id: string;
  email: string;
  role: "admin" | "member";
  accepted_at: string | null;
};
type Svc = { id: string; name: string; kind: string; region: string };

/** Members, invites, sender address and services of the current workspace. */
export function WorkspaceTeam() {
  const { user } = useAuth();
  const { current, refresh, create, workspaces, select } = useWorkspace();
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [services, setServices] = useState<Svc[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "member">("member");
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [svcName, setSvcName] = useState("");
  const [newWs, setNewWs] = useState("");
  const isAdmin = current?.role === "admin";

  const load = useCallback(async () => {
    if (!current) return;
    setName(current.name);
    setFrom(current.email_from ?? "");
    const [m, i, s] = await Promise.all([
      supabase
        .from("workspace_members")
        .select("user_id,email,role")
        .eq("workspace_id", current.id),
      supabase
        .from("workspace_invites")
        .select("id,email,role,accepted_at")
        .eq("workspace_id", current.id)
        .is("accepted_at", null),
      supabase
        .from("workspace_services")
        .select("id,name,kind,region")
        .eq("workspace_id", current.id)
        .order("name"),
    ]);
    setMembers((m.data ?? []) as Member[]);
    setInvites((i.data ?? []) as Invite[]);
    setServices((s.data ?? []) as Svc[]);
  }, [current]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!current)
    return <p className="text-sm text-muted-foreground">Loading workspace…</p>;

  const invite = async () => {
    const e = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))
      return toast.error("Enter a valid email.");
    const { error } = await supabase
      .from("workspace_invites")
      .insert({ workspace_id: current.id, email: e, role });
    if (error) return toast.error(error.message);
    toast.success(`Invited ${e}. They join when they sign in with that email.`);
    setEmail("");
    void load();
  };

  const saveSettings = async () => {
    const f = from.trim();
    if (f && !/^([^<>]+<)?[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+>?$/.test(f))
      return toast.error("Sender must look like Name <alerts@yourdomain.com>.");
    const { error } = await supabase
      .from("workspaces")
      .update({ name: name.trim() || current.name, email_from: f || null })
      .eq("id", current.id);
    if (error) return toast.error(error.message);
    toast.success("Workspace saved");
    void refresh();
  };

  const addService = async () => {
    const n = svcName.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(n))
      return toast.error("Use lowercase letters, numbers and dashes.");
    const { error } = await supabase
      .from("workspace_services")
      .insert({ workspace_id: current.id, name: n });
    if (error) return toast.error(error.message);
    setSvcName("");
    void load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex-1 space-y-1">
          <label className="text-xs text-muted-foreground">
            Workspace name
          </label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={!isAdmin}
          />
        </div>
        <div className="flex-1 space-y-1">
          <label className="text-xs text-muted-foreground">
            Alert email sender
          </label>
          <Input
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            disabled={!isAdmin}
            placeholder="OpsMind Alerts <alerts@yourdomain.com>"
          />
        </div>
        {isAdmin && (
          <Button size="sm" onClick={saveSettings}>
            Save
          </Button>
        )}
      </div>
      <p className="-mt-4 text-[11px] text-muted-foreground">
        The sender must use a domain verified in your Resend account. Without
        one, Resend only delivers to the Resend account owner.
      </p>

      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Members
        </h4>
        <div className="divide-y divide-border/40 rounded-lg border border-border/60">
          {members.map((m) => (
            <div
              key={m.user_id}
              className="flex items-center justify-between px-3 py-2 text-sm"
            >
              <span className="font-mono text-xs">
                {m.email ?? m.user_id.slice(0, 8)}{" "}
                {m.user_id === user?.id && "(you)"}
              </span>
              <span className="flex items-center gap-2">
                {isAdmin && m.user_id !== user?.id ? (
                  <select
                    aria-label="Member role"
                    value={m.role}
                    onChange={async (e) => {
                      await supabase
                        .from("workspace_members")
                        .update({ role: e.target.value as Member["role"] })
                        .eq("workspace_id", current.id)
                        .eq("user_id", m.user_id);
                      void load();
                    }}
                    className="h-7 rounded border border-border bg-background px-1 text-xs"
                  >
                    <option value="member">member</option>
                    <option value="admin">admin</option>
                  </select>
                ) : (
                  <Badge variant="outline" className="text-[10px]">
                    {m.role}
                  </Badge>
                )}
                {(isAdmin || m.user_id === user?.id) && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    aria-label={
                      m.user_id === user?.id
                        ? "Leave workspace"
                        : "Remove member"
                    }
                    onClick={async () => {
                      await supabase
                        .from("workspace_members")
                        .delete()
                        .eq("workspace_id", current.id)
                        .eq("user_id", m.user_id);
                      if (m.user_id === user?.id) await refresh();
                      else void load();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </span>
            </div>
          ))}
          {invites.map((i) => (
            <div
              key={i.id}
              className="flex items-center justify-between px-3 py-2 text-xs text-muted-foreground"
            >
              <span className="flex items-center gap-1.5 font-mono">
                <Mail className="h-3 w-3" /> {i.email}
              </span>
              <span className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px]">
                  invited · {i.role}
                </Badge>
                {isAdmin && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    aria-label="Cancel invite"
                    onClick={async () => {
                      await supabase
                        .from("workspace_invites")
                        .delete()
                        .eq("id", i.id);
                      void load();
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </span>
            </div>
          ))}
        </div>
        {isAdmin && (
          <div className="mt-2 flex gap-2">
            <Input
              placeholder="teammate@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Invite email"
            />
            <select
              aria-label="Invite role"
              value={role}
              onChange={(e) => setRole(e.target.value as Member["role"])}
              className="h-9 rounded-md border border-border bg-background px-2 text-xs"
            >
              <option value="member">member</option>
              <option value="admin">admin</option>
            </select>
            <Button size="sm" className="h-9 gap-1.5" onClick={invite}>
              <UserPlus className="h-3.5 w-3.5" /> Invite
            </Button>
          </div>
        )}
      </div>

      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Services
        </h4>
        <div className="flex flex-wrap gap-2">
          {services.length === 0 && (
            <p className="text-xs text-muted-foreground">No services yet.</p>
          )}
          {services.map((s) => (
            <Badge key={s.id} variant="outline" className="gap-1.5 font-mono">
              {s.name}
              <button
                aria-label={`Remove ${s.name}`}
                onClick={async () => {
                  await supabase
                    .from("workspace_services")
                    .delete()
                    .eq("id", s.id);
                  void load();
                }}
              >
                ×
              </button>
            </Badge>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <Input
            placeholder="checkout-api"
            value={svcName}
            onChange={(e) => setSvcName(e.target.value)}
            aria-label="New service name"
          />
          <Button size="sm" className="h-9" onClick={addService}>
            Add service
          </Button>
        </div>
      </div>

      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Other workspaces
        </h4>
        <div className="flex flex-wrap gap-2">
          {workspaces.map((w) => (
            <Button
              key={w.id}
              size="sm"
              variant={w.id === current.id ? "default" : "outline"}
              onClick={() => select(w.id)}
            >
              {w.name}
            </Button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <Input
            placeholder="New workspace name"
            value={newWs}
            onChange={(e) => setNewWs(e.target.value)}
            aria-label="New workspace name"
          />
          <Button
            size="sm"
            className="h-9"
            onClick={async () => {
              if (newWs.trim() && (await create(newWs.trim()))) setNewWs("");
            }}
          >
            Create
          </Button>
        </div>
      </div>
    </div>
  );
}
