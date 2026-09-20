import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Mail, Loader2, Github, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/app/Logo";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { MOCK_AUTH_ENABLED, useAuth, type UserRole } from "@/contexts/AuthContext";
import { toast } from "sonner";

export default function Login() {
  const navigate = useNavigate();
  const { session, isLoading, loginSimulated } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [params] = useSearchParams();

  // Where to go after sign-in: a same-origin relative path, or the dashboard.
  const rawNext = params.get("next") ?? "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";

  // If already logged in, continue to the intended destination
  if (!isLoading && session) {
    return <Navigate to={next} replace />;
  }

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") || "");
    const password = String(fd.get("password") || "");
    setSubmitting(true);
    try {
      if (mode === "register") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}${next}`,
          },
        });
        if (error) throw error;
        toast.success("Account created", {
          description: "Check your inbox to confirm, then sign in.",
        });
        setMode("login");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back");
        navigate(next);
      }
    } catch (err: any) {
      toast.error(err.message ?? "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const onGoogle = async () => {
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}${next}`,
        },
      });
      if (error) throw error;
      // Browser will redirect to Google — no further action needed here
    } catch (err: any) {
      toast.error(err.message ?? "Google sign-in failed");
      setGoogleLoading(false);
    }
  };

  const onGithub = async () => {
    setGithubLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "github",
        options: {
          redirectTo: `${window.location.origin}${next}`,
        },
      });
      if (error) throw error;
    } catch (err: any) {
      toast.error(err.message ?? "GitHub sign-in failed");
      setGithubLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background relative overflow-hidden">
      {/* Left panel - Hero info (visible on lg screens) */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 border-r border-border overflow-hidden">
        {/* Background grids/gradients identical to index.tsx */}
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-radial pointer-events-none" />

        <Link to="/" className="relative flex items-center gap-2">
          <Logo />
        </Link>

        <div className="relative z-10 my-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 backdrop-blur text-xs text-muted-foreground animate-in-up">
            <span className="pulse-dot inline-block w-1.5 h-1.5 rounded-full bg-primary text-primary" />
            <span className="font-mono">v0.1 · early access open</span>
          </div>
          <h2 className="font-display text-4xl lg:text-5xl font-bold leading-[1.1] tracking-tight">
            The operations console
            <br />
            for <span className="glow-text">engineering teams.</span>
          </h2>
          <p className="text-muted-foreground max-w-md leading-relaxed">
            OpsMind unifies realtime infrastructure monitoring, deploy intelligence, and workflow
            analytics into one dark, fast, and beautifully designed command surface.
          </p>
          <div className="flex gap-2 font-mono text-xs">
            <span className="px-3 py-1 rounded-full border border-primary/20 bg-primary/5 text-primary">
              status: operational
            </span>
            <span className="px-3 py-1 rounded-full border border-accent/20 bg-accent/5 text-accent">
              region: us-east-1
            </span>
          </div>
        </div>

        <div className="relative text-xs font-mono text-muted-foreground">
          // opsmind-observability-platform · v0.1
        </div>
      </div>

      {/* Right panel - Auth form */}
      <div className="flex items-center justify-center p-8 relative z-10">
        <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none lg:hidden" />
        <div className="w-full max-w-sm space-y-6">
          <div>
            <div className="flex justify-center mb-6 lg:hidden">
              <Logo />
            </div>
            <h1 className="text-2xl font-bold font-display">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {mode === "login"
                ? "Sign in to access your dashboard."
                : "Start building your operations command center."}
            </p>
          </div>

          {/* OAuth Buttons */}
          <div className="space-y-3">
            <Button
              type="button"
              variant="outline"
              className="w-full flex items-center justify-center gap-2 border-border bg-card/40 backdrop-blur h-11 hover:bg-muted/40 transition-colors"
              onClick={onGoogle}
              disabled={googleLoading || githubLoading}
            >
              {googleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
              )}
              Continue with Google
            </Button>

            <Button
              type="button"
              variant="outline"
              className="w-full flex items-center justify-center gap-2 border-border bg-card/40 backdrop-blur h-11 hover:bg-muted/40 transition-colors"
              onClick={onGithub}
              disabled={githubLoading || googleLoading}
            >
              {githubLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Github className="h-4 w-4" />
              )}
              Continue with GitHub
            </Button>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono text-muted-foreground">
            <div className="h-px flex-1 bg-border" /> or <div className="h-px flex-1 bg-border" />
          </div>

          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground animate-pulse" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="you@opsmind.io"
                  className="pl-9 bg-card/20 border-border"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  className="pl-9 bg-card/20 border-border"
                />
              </div>
            </div>
            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-primary text-primary-foreground hover:opacity-90 shadow-glow h-11"
            >
              {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {mode === "login" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <div className="text-sm text-muted-foreground text-center">
            {mode === "login" ? "New here?" : "Already registered?"}{" "}
            <button
              onClick={() => setMode(mode === "login" ? "register" : "login")}
              className="text-primary hover:underline font-medium"
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </div>
          <div className="text-xs text-muted-foreground text-center font-mono">
            Secured by Supabase Auth · email confirmation required
          </div>

          {/* Local testing credentials bypass */}
          {MOCK_AUTH_ENABLED && (
            <div className="border-t border-border/40 pt-5 mt-4 space-y-4 font-sans">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground font-mono flex items-center gap-1.5 justify-center">
                <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse" />
                Simulated Accounts (Local Testing)
              </h3>
              <p className="text-[10px] text-muted-foreground text-center leading-relaxed max-w-[280px] mx-auto">
                Click to instantly bypass Supabase auth and simulate logging in with different
                member roles.
              </p>
              <div className="grid gap-2">
                {[
                  {
                    name: "Sravanthi",
                    email: "sravanthi@opsmind.io",
                    label: "Team Leader / Owner",
                    role: "Owner",
                  },
                  {
                    name: "Alex Rivera",
                    email: "alex@opsmind.io",
                    label: "Team Admin",
                    role: "Admin",
                  },
                  {
                    name: "Sarah Chen",
                    email: "sarah@opsmind.io",
                    label: "Team Member",
                    role: "Member",
                  },
                ].map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => {
                      if (loginSimulated) {
                        loginSimulated(account.email, account.role as UserRole);
                        toast.success(`Logged in as ${account.name} (${account.label})`);
                        navigate("/dashboard");
                      }
                    }}
                    className="flex items-center justify-between p-2.5 border border-border/60 bg-muted/10 hover:bg-muted/20 hover:border-primary/30 rounded-lg text-left transition-colors font-mono text-[10px]"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-semibold text-foreground truncate">{account.name}</div>
                      <div className="text-[9px] text-muted-foreground truncate">
                        {account.email}
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className="text-[8px] uppercase tracking-wider border-primary/20 text-primary bg-primary/5 shrink-0 scale-90"
                    >
                      {account.label.split(" / ")[0]}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
