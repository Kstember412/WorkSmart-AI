import { ShieldAlert } from "lucide-react";
import { DISCLAIMER } from "@/lib/tools";
import { cn } from "@/lib/utils";

export function Disclaimer({ className }: { className?: string }) {
  return (
    <p
      role="note"
      className={cn(
        "flex items-start gap-2 rounded-lg border border-border bg-muted px-3 py-2.5 text-xs text-muted-foreground",
        className,
      )}
    >
      <ShieldAlert className="mt-px size-4 shrink-0 text-primary-strong" aria-hidden="true" />
      <span>{DISCLAIMER}</span>
    </p>
  );
}
