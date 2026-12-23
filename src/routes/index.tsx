import { useEffect } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Disclaimer } from "@/components/disclaimer";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { TOOLS } from "@/lib/tools";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WorkSmart AI — AI Workplace Productivity Assistant" },
      { name: "description", content: "Five AI tools in one workspace: email drafts, meeting summaries, daily plans, research briefs and a chatbot." },
      { property: "og:title", content: "WorkSmart AI — AI Workplace Productivity Assistant" },
      { property: "og:description", content: "Five AI tools in one workspace: email drafts, meeting summaries, daily plans, research briefs and a chatbot." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();

  // Signed-in visitors, including those returning from Google or Lovable sign-in, go to the app.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && event === "SIGNED_IN") void navigate({ to: "/dashboard", replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 sm:px-6">
          <span className="flex min-w-0 items-center gap-2.5 text-lg font-bold text-sidebar-accent-foreground">
            <LogoMark /> <span className="truncate">WorkSmart AI</span>
          </span>
          <Button asChild size="sm">
            <Link to="/auth">Sign in</Link>
          </Button>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20">
          <p className="text-sm font-semibold uppercase tracking-widest text-sidebar-primary">
            AI Workplace Productivity Assistant
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight text-sidebar-accent-foreground sm:text-6xl">
            Get through the busywork. <span className="text-sidebar-primary">Keep the thinking.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-sidebar-foreground/85 sm:text-lg">
            Draft emails, summarise meetings, plan your day, research a topic and chat with an
            assistant — every result is editable and saved to your account.
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link to="/auth">
              Get started <ArrowRight />
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <h2 className="text-2xl font-bold tracking-tight">Five tools in one app</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <li key={tool.key} className="rounded-xl border border-border bg-card p-5 shadow-card">
              <span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary-strong">
                <tool.icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-semibold">{tool.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{tool.short}</p>
            </li>
          ))}
        </ul>
        <Disclaimer className="mt-10" />
      </main>
    </div>
  );
}
