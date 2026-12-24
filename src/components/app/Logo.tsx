import { cn } from "@/lib/utils";

export function Logo({
  className,
  withText = true,
}: {
  className?: string;
  withText?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="relative">
        <div className="w-8 h-8 rounded-md bg-gradient-primary grid place-items-center shadow-glow">
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 text-primary-foreground"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <path
              d="M4 17 L9 12 L13 16 L20 7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="20" cy="7" r="1.5" fill="currentColor" />
          </svg>
        </div>
      </div>
      {withText && (
        <span className="font-display text-lg font-bold tracking-tight">
          ops<span className="glow-text">mind</span>
        </span>
      )}
    </div>
  );
}
