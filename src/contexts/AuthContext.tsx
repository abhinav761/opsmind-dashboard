import { createContext, useContext, useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type AuthContextType = {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
  loginSimulated?: (email: string) => void;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
  signOut: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if there is a local simulated session first
    const savedUser = localStorage.getItem("om_mock_auth_user");
    const savedSession = localStorage.getItem("om_mock_auth_session");

    if (savedUser && savedSession) {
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
      // Only update if there is no simulated session active
      if (!localStorage.getItem("om_mock_auth_user")) {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loginSimulated = (email: string) => {
    const name = email.split("@")[0];
    const displayName = name.charAt(0).toUpperCase() + name.slice(1);

    const u: User = {
      id: `mock-${name}-${Date.now()}`,
      app_metadata: {},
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

  return (
    <AuthContext.Provider value={{ user, session, isLoading, signOut, loginSimulated }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
