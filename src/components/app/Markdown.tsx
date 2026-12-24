import { cn } from "@/lib/utils";

/**
 * Tiny markdown renderer for AI analysis output.
 * Supports headings, bullet/numbered lists, bold and inline code — enough for
 * the structured incident reports the model returns.
 */
function inline(text: string, keyBase: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return parts.map((p, i) => {
    const key = `${keyBase}-${i}`;
    if (p.startsWith("**") && p.endsWith("**")) {
      return (
        <strong key={key} className="font-semibold text-foreground">
          {p.slice(2, -2)}
        </strong>
      );
    }
    if (p.startsWith("`") && p.endsWith("`")) {
      return (
        <code
          key={key}
          className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em] text-accent"
        >
          {p.slice(1, -1)}
        </code>
      );
    }
    return <span key={key}>{p}</span>;
  });
}

export function Markdown({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const lines = content.split("\n");

  return (
    <div
      className={cn(
        "space-y-2 text-sm leading-relaxed text-muted-foreground",
        className,
      )}
    >
      {lines.map((line, i) => {
        const key = `l-${i}`;
        const trimmed = line.trim();
        if (!trimmed) return <div key={key} className="h-1" />;

        if (trimmed.startsWith("### ")) {
          return (
            <h4
              key={key}
              className="pt-2 font-display text-sm font-semibold text-foreground"
            >
              {inline(trimmed.slice(4), key)}
            </h4>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h3
              key={key}
              className="pt-3 font-display text-base font-semibold text-foreground"
            >
              {inline(trimmed.slice(3), key)}
            </h3>
          );
        }
        if (trimmed.startsWith("# ")) {
          return (
            <h2
              key={key}
              className="pt-3 font-display text-lg font-semibold text-foreground"
            >
              {inline(trimmed.slice(2), key)}
            </h2>
          );
        }
        if (/^[-*]\s+/.test(trimmed)) {
          return (
            <div key={key} className="flex gap-2 pl-1">
              <span className="mt-[0.45rem] h-1 w-1 shrink-0 rounded-full bg-primary" />
              <span>{inline(trimmed.replace(/^[-*]\s+/, ""), key)}</span>
            </div>
          );
        }
        const numbered = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
        if (numbered) {
          return (
            <div key={key} className="flex gap-2 pl-1">
              <span className="font-mono text-xs text-primary">
                {numbered[1]}.
              </span>
              <span>{inline(numbered[2], key)}</span>
            </div>
          );
        }
        return <p key={key}>{inline(trimmed, key)}</p>;
      })}
    </div>
  );
}
