import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

export type Workspace = {
  id: string;
  name: string;
  role: "admin" | "member";
  email_from: string | null;
};

type Ctx = {
  workspaces: Workspace[];
  current: Workspace | null;
  loading: boolean;
  select: (id: string) => void;
  refresh: () => Promise<void>;
  create: (name: string) => Promise<string | null>;
};

const WorkspaceContext = createContext<Ctx>({
  workspaces: [],
  current: null,
  loading: true,
  select: () => {},
  refresh: async () => {},
  create: async () => null,
});

const KEY = "om_workspace";

/** Team workspaces the signed-in user belongs to; membership is enforced by the database. */
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(() =>
    localStorage.getItem(KEY),
  );
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setWorkspaces([]);
      setLoading(false);
      return;
    }
    await supabase.rpc("accept_my_invites");
    const { data } = await supabase
      .from("workspace_members")
      .select("role, workspaces(id,name,email_from)")
      .eq("user_id", user.id);
    let list = (
      (data ?? []) as unknown as {
        role: Workspace["role"];
        workspaces: Omit<Workspace, "role"> | null;
      }[]
    )
      .filter((r) => r.workspaces)
      .map((r) => ({ ...r.workspaces!, role: r.role }));
    if (list.length === 0) {
      const { data: id } = await supabase.rpc("create_workspace", {
        _name: "My workspace",
      });
      if (id)
        list = [
          {
            id: id as string,
            name: "My workspace",
            role: "admin",
            email_from: null,
          },
        ];
    }
    setWorkspaces(list);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  const current =
    workspaces.find((w) => w.id === currentId) ?? workspaces[0] ?? null;

  const select = (id: string) => {
    localStorage.setItem(KEY, id);
    setCurrentId(id);
  };

  const create = async (name: string) => {
    const { data, error } = await supabase.rpc("create_workspace", {
      _name: name,
    });
    if (error) return null;
    await refresh();
    select(data as string);
    return data as string;
  };

  return (
    <WorkspaceContext.Provider
      value={{ workspaces, current, loading, select, refresh, create }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export const useWorkspace = () => useContext(WorkspaceContext);
