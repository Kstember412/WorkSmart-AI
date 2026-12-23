import type { ReactNode } from "react";
import { Check, Copy, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Disclaimer } from "@/components/disclaimer";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function ToolPage(props: {
  title: string;
  description: string;
  input: ReactNode;
  output: ReactNode | null;
  generating: boolean;
  missing?: boolean;
  emptyHint: string;
  copyText?: string;
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{props.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{props.description}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section
          aria-label="Input"
          className="h-fit rounded-xl border border-border bg-card p-4 shadow-card sm:p-5"
        >
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Input
          </h2>
          {props.input}
        </section>

        <section
          aria-label="Output"
          className="rounded-xl border border-border bg-card p-4 shadow-card sm:p-5"
        >
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Output <span className="font-normal normal-case tracking-normal">· editable</span>
            </h2>
            {props.output ? (
              <div className="flex shrink-0 gap-2">
                {props.copyText !== undefined ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      void navigator.clipboard
                        .writeText(props.copyText ?? "")
                        .then(() => toast.success("Copied"));
                    }}
                  >
                    <Copy /> Copy
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  disabled={!props.dirty || props.saving}
                  onClick={props.onSave}
                >
                  {props.saving ? (
                    <Loader2 className="animate-spin" />
                  ) : props.dirty ? (
                    <Save />
                  ) : (
                    <Check />
                  )}
                  {props.dirty ? "Save changes" : "Saved"}
                </Button>
              </div>
            ) : null}
          </div>

          {props.generating ? (
            <div
              className="flex min-h-56 flex-col items-center justify-center gap-3 text-sm text-muted-foreground"
              role="status"
            >
              <Loader2 className="size-6 animate-spin text-primary" />
              Working on it — this can take a little while…
            </div>
          ) : props.output ? (
            props.output
          ) : (
            <div className="flex min-h-56 items-center justify-center rounded-lg border border-dashed border-border px-6 text-center text-sm text-muted-foreground">
              {props.missing ? "This saved output could not be found." : props.emptyHint}
            </div>
          )}
        </section>
      </div>

      <Disclaimer />
    </div>
  );
}

export function OutputField(props: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", props.className)}>
      <Label htmlFor={props.id}>{props.label}</Label>
      <Textarea
        id={props.id}
        value={props.value}
        rows={props.rows ?? 5}
        onChange={(event) => props.onChange(event.target.value)}
        className="resize-y leading-relaxed"
      />
    </div>
  );
}

export function GenerateButton(props: { pending: boolean; disabled?: boolean; children: ReactNode }) {
  return (
    <Button type="submit" className="w-full" disabled={props.pending || props.disabled}>
      {props.pending ? <Loader2 className="animate-spin" /> : null}
      {props.pending ? "Generating…" : props.children}
    </Button>
  );
}
