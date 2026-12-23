import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { ArrowRight, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProfile } from "@/hooks/use-profile";
import { supabase } from "@/integrations/supabase/client";
import {
  OUTPUT_TOOL_URL,
  TOOLS,
  isOutputTool,
  pickFocus,
  type TasksOutput,
} from "@/lib/tools";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — WorkSmart AI" },
      { name: "description", content: "Today's focus, quick actions and your recent AI outputs." },
      { property: "og:title", content: "Dashboard — WorkSmart AI" },
      { property: "og:description", content: "Today's focus, quick actions and your recent AI outputs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const priorityClass = {
  High: "bg-primary text-primary-foreground",
  Medium: "bg-accent text-accent-foreground",
  Low: "bg-muted text-muted-foreground",
} as const;

function Dashboard() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const profile = useProfile(user.id);

  const outputs = useQuery({
    queryKey: ["outputs", "recent"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("outputs")
        .select("id, tool, title, updated_at")
        .order("updated_at", { ascending: false })
        .order("id")
        .limit(8);
      if (error) throw error;
      return data;
    },
  });

  const plan = useQuery({
    queryKey: ["outputs", "latest-plan"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("outputs")
        .select("id, content")
        .eq("tool", "tasks")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("outputs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["outputs"] }),
    onError: () => toast.error("That output could not be deleted."),
  });

  const schedule = (plan.data?.content as TasksOutput | undefined)?.schedule ?? [];
  const focus = pickFocus(schedule);
  const firstName = profile.data?.displayName.trim().split(/\s+/)[0];
  const today = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <header>
        <p className="text-sm font-medium text-primary-strong">{today}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          {firstName ? `Welcome back, ${firstName}` : "Welcome back"}
        </h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section
          aria-labelledby="focus-heading"
          className="rounded-xl bg-sidebar p-5 text-sidebar-foreground shadow-card sm:p-6"
        >
          <div className="flex items-center gap-2">
            <Target className="size-5 text-sidebar-primary" aria-hidden="true" />
            <h2 id="focus-heading" className="text-lg font-semibold text-sidebar-accent-foreground">
              Today's Focus
            </h2>
          </div>
          {plan.isLoading ? (
            <div className="mt-5 space-y-3">
              <Skeleton className="h-12 bg-sidebar-accent" />
              <Skeleton className="h-12 bg-sidebar-accent" />
            </div>
          ) : focus.length > 0 ? (
            <>
              <ol className="mt-5 space-y-3">
                {focus.map((item, index) => (
                  <li
                    key={`${item.time}-${index}`}
                    className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg bg-sidebar-accent p-3"
                  >
                    <span className="flex size-7 items-center justify-center rounded-full bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground">
                      {index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium text-sidebar-accent-foreground">
                        {item.task}
                      </span>
                      <span className="block text-xs text-sidebar-foreground/80">{item.time}</span>
                    </span>
                  </li>
                ))}
              </ol>
              {plan.data ? (
                <Link
                  to="/task-planner"
                  search={{ id: plan.data.id }}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-sidebar-primary hover:underline"
                >
                  Open full schedule <ArrowRight className="size-4" />
                </Link>
              ) : null}
            </>
          ) : (
            <div className="mt-5">
              <p className="text-sm text-sidebar-foreground/80">
                Plan your day and your top priorities will show up here.
              </p>
              <Button asChild className="mt-4">
                <Link to="/task-planner">Plan my day</Link>
              </Button>
            </div>
          )}
        </section>

        <section aria-labelledby="actions-heading">
          <h2 id="actions-heading" className="mb-3 text-lg font-semibold">
            Quick Actions
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {TOOLS.map((tool) => (
              <Link
                key={tool.key}
                to={tool.url}
                className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-card transition-colors hover:border-primary hover:bg-primary-soft"
              >
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary-strong group-hover:bg-primary group-hover:text-primary-foreground">
                  <tool.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{tool.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{tool.short}</span>
                </span>
                <ArrowRight className="size-4 text-muted-foreground group-hover:text-primary-strong" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section
        aria-labelledby="recent-heading"
        className="rounded-xl border border-border bg-card shadow-card"
      >
        <h2 id="recent-heading" className="border-b border-border px-4 py-3 text-lg font-semibold sm:px-5">
          Recent Outputs
        </h2>
        {outputs.isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : outputs.isError ? (
          <p className="p-5 text-sm text-destructive">Your recent outputs could not be loaded.</p>
        ) : outputs.data && outputs.data.length > 0 ? (
          <ul className="divide-y divide-border">
            {outputs.data.map((row) => {
              if (!isOutputTool(row.tool)) return null;
              const tool = TOOLS.find((t) => t.key === row.tool);
              if (!tool) return null;
              return (
                <li
                  key={row.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-2 py-1 sm:px-3"
                >
                  <Link
                    to={OUTPUT_TOOL_URL[row.tool]}
                    search={{ id: row.id }}
                    className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg px-2 py-2 hover:bg-accent"
                  >
                    <span className="flex size-8 items-center justify-center rounded-md bg-primary-soft text-primary-strong">
                      <tool.icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">
                        {row.title || tool.title}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {tool.title} ·{" "}
                        {formatDistanceToNow(new Date(row.updated_at), { addSuffix: true })}
                      </span>
                    </span>
                  </Link>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${row.title || tool.title}`}
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(row.id)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="p-5 text-sm text-muted-foreground">
            Nothing yet. Anything you generate with the tools is saved here automatically.
          </p>
        )}
      </section>
    </div>
  );
}
