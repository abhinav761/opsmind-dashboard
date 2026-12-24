import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Markdown } from "@/components/app/Markdown";
import { toast } from "sonner";
import { Loader2, MessageSquareText, Trash2 } from "lucide-react";

type Followup = {
  id: string;
  question: string;
  answer: string;
  created_at: string;
};

const SUGGESTIONS = [
  "What evidence supports the top root cause?",
  "Which remediation step should we do first, and why?",
  "Could a recent deploy explain this?",
];

/** Ask follow-up questions about a saved root-cause report; answers cite the report. */
export function ReportFollowUp({
  reportId,
  title,
}: {
  reportId: string;
  title: string;
}) {
  const [items, setItems] = useState<Followup[]>([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [running, setRunning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("rca_followups")
      .select("id,question,answer,created_at")
      .eq("report_id", reportId)
      .order("created_at");
    setItems((data ?? []) as Followup[]);
  }, [reportId]);

  useEffect(() => {
    setAnswer("");
    void load();
  }, [load]);

  const ask = async (q: string) => {
    const text = q.trim();
    if (!text || running) return;
    setRunning(true);
    setAnswer("");
    const controller = new AbortController();
    abortRef.current = controller;
    let full = "";
    try {
      const { data: report, error: rErr } = await supabase
        .from("rca_reports")
        .select("title,service,time_range,inputs,analysis")
        .eq("id", reportId)
        .single();
      if (rErr || !report) throw new Error("Could not load the saved report.");
      const { data: s } = await supabase.auth.getSession();
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/rca-analyze`,
        {
          method: "POST",
          signal: controller.signal,
          headers: {
            "content-type": "application/json",
            ...(s.session
              ? { authorization: `Bearer ${s.session.access_token}` }
              : {}),
          },
          body: JSON.stringify({
            mode: "followup",
            report,
            question: text,
            history: items.map(({ question, answer }) => ({
              question,
              answer,
            })),
          }),
        },
      );
      if (!res.ok || !res.body) {
        const p = await res.json().catch(() => null);
        throw new Error(p?.error ?? "The question could not be answered.");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const evt = JSON.parse(line);
            if (evt.t === "text") {
              full += evt.v;
              setAnswer(full);
            } else if (evt.t === "error") throw new Error(evt.v);
          } catch (e) {
            if (e instanceof Error && e.message && !(e instanceof SyntaxError))
              throw e;
          }
        }
      }
      if (full.trim()) {
        const { data: u } = await supabase.auth.getUser();
        await supabase.from("rca_followups").insert({
          report_id: reportId,
          question: text,
          answer: full,
          user_id: u.user?.id,
        });
        setQuestion("");
        setAnswer("");
        void load();
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") toast.info("Stopped.");
      else toast.error((e as Error).message);
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  return (
    <div className="card-surface rounded-xl p-4">
      <h3 className="flex items-center gap-2 font-display text-sm font-semibold">
        <MessageSquareText className="h-4 w-4 text-accent" /> Ask about “{title}
        ”
      </h3>
      <div className="mt-3 space-y-4">
        {items.map((f) => (
          <div key={f.id} className="space-y-1 border-b border-border/40 pb-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium">Q: {f.question}</p>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                aria-label="Delete follow-up"
                onClick={async () => {
                  await supabase.from("rca_followups").delete().eq("id", f.id);
                  void load();
                }}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
            <div className="text-sm">
              <Markdown content={f.answer} />
            </div>
          </div>
        ))}
        {(running || answer) && (
          <div className="space-y-1">
            <p className="text-xs font-medium">Q: {question}</p>
            {answer ? (
              <Markdown content={answer} />
            ) : (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" /> Reading the report…
              </p>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              disabled={running}
              onClick={() => {
                setQuestion(s);
                void ask(s);
              }}
              className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground hover:text-foreground"
            >
              {s}
            </button>
          ))}
        </div>
        <Textarea
          aria-label="Follow-up question"
          placeholder="Ask a follow-up question about this report…"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={2}
          disabled={running}
        />
        <div className="flex justify-end gap-2">
          {running ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => abortRef.current?.abort()}
            >
              Stop
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => ask(question)}
              disabled={!question.trim()}
            >
              Ask
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
