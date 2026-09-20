import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

/**
 * Server-managed role. Only values present in `user.app_metadata.role`
 * (set via the Supabase Admin API / dashboard) are honored; anything else
 * resolves to "Member" so unknown or missing roles fail closed.
 */
export type UserRole = "Owner" | "Admin" | "Member";

const resolveRole = (user: User | null): UserRole => {
  const raw = user?.app_metadata?.role;
  return raw === "Owner" || raw === "Admin" ? raw : "Member";
};

type AuthContextType = {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  loginSimulated?: (email: string, role?: UserRole) => void;
  role: UserRole;
  /** True for Owner/Admin — gates leader-only UI (Leader Console, admin actions). */
  isLeader: boolean;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
  signOut: async () => {},
  role: "Member",
  isLeader: false,
});

export const MOCK_AUTH_ENABLED =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_MOCK_AUTH === "1";

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if there is a local simulated session first
    const savedUser = localStorage.getItem("om_mock_auth_user");
    const savedSession = localStorage.getItem("om_mock_auth_session");

    if (MOCK_AUTH_ENABLED && savedUser && savedSession) {
      setUser(JSON.parse(savedUser));
      setSession(JSON.parse(savedSession));
      setIsLoading(false);
      return;
    }

    // Get initial session from Supabase
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      // Skip the update only when a simulated (mock) session is actively stored.
      // Previously this was gated on MOCK_AUTH_ENABLED which is false in production,
      // causing OAuth logins to never update the session state in prod.
      const hasMockSession = !!localStorage.getItem("om_mock_auth_user");
      if (!hasMockSession) {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);


  const loginSimulated = (email: string, role: UserRole = "Member") => {
    if (!MOCK_AUTH_ENABLED) {
      console.warn("[Auth] Simulated login is disabled outside development.");
      return;
    }
    const name = email.split("@")[0];
    const displayName = name.charAt(0).toUpperCase() + name.slice(1);

    const u: User = {
      id: `mock-${name}-${Date.now()}`,
      app_metadata: { role },
      user_metadata: { display_name: displayName, full_name: displayName },
      aud: "authenticated",
      created_at: new Date().toISOString(),
      email: email.toLowerCase(),
      role: "authenticated",
      updated_at: new Date().toISOString(),
    } as any;

    const s: Session = {
      access_token: "mock-jwt-token-access",
      token_type: "bearer",
      expires_in: 3600,
      refresh_token: "mock-jwt-token-refresh",
      user: u,
    };

    setUser(u);
    setSession(s);
    localStorage.setItem("om_mock_auth_user", JSON.stringify(u));
    localStorage.setItem("om_mock_auth_session", JSON.stringify(s));
  };

  const signOut = async () => {
    localStorage.removeItem("om_mock_auth_user");
    localStorage.removeItem("om_mock_auth_session");
    setUser(null);
    setSession(null);
    await supabase.auth.signOut();
  };

  const role = useMemo(() => resolveRole(user), [user]);
  const isLeader = role === "Owner" || role === "Admin";

  return (
    <AuthContext.Provider
      value={{ user, session, isLoading, signOut, loginSimulated, role, isLeader }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
