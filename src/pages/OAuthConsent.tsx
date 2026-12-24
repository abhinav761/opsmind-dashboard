import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/Logo";
import { supabase } from "@/lib/supabase";

type ConsentClient = { name?: string; client_name?: string };
type ConsentDetails = {
  client?: ConsentClient;
  redirect_url?: string;
  redirect_to?: string;
};

const oauth = () => (supabase.auth as unknown as { oauth: any }).oauth;

export default function OAuthConsent() {
  const [params] = useSearchParams();
  const authorizationId = params.get("authorization_id") ?? "";
  const [details, setDetails] = useState<ConsentDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!authorizationId) return setError("Missing authorization_id");
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) {
        const next = window.location.pathname + window.location.search;
        window.location.href = "/login?next=" + encodeURIComponent(next);
        return;
      }
      const { data, error } =
        await oauth().getAuthorizationDetails(authorizationId);
      if (!active) return;
      if (error) return setError(error.message);
      const immediate = data?.redirect_url ?? data?.redirect_to;
      if (immediate && !data?.client) {
        window.location.href = immediate;
        return;
      }
      setDetails(data);
    })();
    return () => {
      active = false;
    };
  }, [authorizationId]);

  async function decide(approve: boolean) {
    setBusy(true);
    const { data, error } = approve
      ? await oauth().approveAuthorization(authorizationId)
      : await oauth().denyAuthorization(authorizationId);
    if (error) {
      setBusy(false);
      return setError(error.message);
    }
    const target = data?.redirect_url ?? data?.redirect_to;
    if (!target) {
      setBusy(false);
      return setError("No redirect returned by the authorization server.");
    }
    window.location.href = target;
  }

  const clientName =
    details?.client?.name ?? details?.client?.client_name ?? "an app";

  return (
    <main className="min-h-screen flex items-center justify-center p-8 bg-background relative">
      <div className="absolute inset-0 grid-bg opacity-20 pointer-events-none" />
      <div className="relative w-full max-w-md space-y-6 rounded-xl border border-border bg-card/60 backdrop-blur p-8">
        <Logo />
        {error ? (
          <>
            <h1 className="text-xl font-display font-bold">
              Authorization request failed
            </h1>
            <p className="text-sm text-muted-foreground">{error}</p>
          </>
        ) : !details ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading authorization
            request…
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 text-primary text-xs font-mono uppercase tracking-widest">
              <ShieldCheck className="h-4 w-4" /> Authorize access
            </div>
            <h1 className="text-2xl font-display font-bold">
              Connect {clientName} to OpsMind
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {clientName} will be able to read your OpsMind metrics, logs and
              deploys, and open or update incidents, acting as you.
            </p>
            <div className="flex gap-3 pt-2">
              <Button
                disabled={busy}
                onClick={() => decide(true)}
                className="flex-1 bg-gradient-primary text-primary-foreground hover:opacity-90"
              >
                {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Approve
              </Button>
              <Button
                disabled={busy}
                variant="outline"
                onClick={() => decide(false)}
                className="flex-1"
              >
                Deny
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
