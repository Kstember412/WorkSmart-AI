import { useEffect, useState, type FormEvent } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — WorkSmart AI" },
      { name: "description", content: "Sign in to WorkSmart AI to use your AI productivity tools and saved outputs." },
      { property: "og:title", content: "Sign in — WorkSmart AI" },
      { property: "og:description", content: "Sign in to WorkSmart AI to use your AI productivity tools and saved outputs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "sign-in" | "sign-up" | "forgot";

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" className="!size-[18px]">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

const providerClass =
  "h-10 w-full justify-center gap-2.5 border-provider-border bg-background px-3 text-sm font-medium text-provider-foreground hover:bg-muted hover:text-provider-foreground";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && event === "SIGNED_IN") void navigate({ to: "/dashboard", replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "sign-in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) toast.error(error.message);
      } else if (mode === "sign-up") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: name.trim() },
          },
        });
        if (error) toast.error(error.message);
        else if (!data.session)
          setNotice("Check your email and click the confirmation link to finish creating your account.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) toast.error(error.message);
        else setNotice("If that email has an account, a link to reset the password is on its way.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function provider(which: "google" | "lovable") {
    const result = await lovable.auth.signInWithOAuth(which, {
      redirect_uri: window.location.origin,
    });
    if (result.error) toast.error("Sign-in did not complete. Please try again.");
  }

  const heading =
    mode === "sign-in" ? "Sign in" : mode === "sign-up" ? "Create your account" : "Reset your password";

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-bold text-sidebar-accent-foreground">
          <LogoMark /> WorkSmart AI
        </Link>
        <div>
          <p className="text-4xl font-extrabold leading-tight tracking-tight text-sidebar-accent-foreground">
            Five AI tools.
            <br />
            <span className="text-sidebar-primary">One workday, sorted.</span>
          </p>
          <p className="mt-4 max-w-md text-sm text-sidebar-foreground/80">
            Emails, meeting summaries, daily plans, research and chat — all saved privately to your account.
          </p>
        </div>
        <p className="text-xs text-sidebar-foreground/60">AI Workplace Productivity Assistant</p>
      </div>

      <div className="flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-8 flex items-center gap-2.5 text-lg font-bold lg:hidden">
            <LogoMark /> WorkSmart AI
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">{heading}</h1>

          {mode !== "forgot" ? (
            <>
              <div className="mt-6 space-y-2.5">
                <Button type="button" variant="outline" className={providerClass} onClick={() => void provider("google")}>
                  <GoogleLogo /> Continue with Google
                </Button>
                <Button type="button" variant="outline" className={providerClass} onClick={() => void provider("lovable")}>
                  <LovableMark className="!size-[18px]" /> Continue with Lovable
                </Button>
              </div>
              <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> or with email <span className="h-px flex-1 bg-border" />
              </div>
            </>
          ) : (
            <p className="mb-6 mt-2 text-sm text-muted-foreground">
              Enter your email and we'll send you a link to set a new password.
            </p>
          )}

          <form className="space-y-4" onSubmit={(event) => void submit(event)}>
            {mode === "sign-up" ? (
              <div className="space-y-1.5">
                <Label htmlFor="name">Your name</Label>
                <Input id="name" required maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required maxLength={255} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {mode !== "forgot" ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  {mode === "sign-in" ? (
                    <button type="button" className="text-xs font-medium text-primary-strong hover:underline" onClick={() => { setMode("forgot"); setNotice(null); }}>
                      Forgot password?
                    </button>
                  ) : null}
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            ) : null}
            {notice ? (
              <p role="status" className="rounded-lg bg-primary-soft px-3 py-2.5 text-sm text-accent-foreground">
                {notice}
              </p>
            ) : null}
            <Button type="submit" className="h-10 w-full" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : null}
              {mode === "sign-in" ? "Sign in" : mode === "sign-up" ? "Create account" : "Send reset link"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "sign-in" ? "New to WorkSmart AI?" : "Already have an account?"}{" "}
            <button
              type="button"
              className="font-semibold text-primary-strong hover:underline"
              onClick={() => {
                setMode(mode === "sign-in" ? "sign-up" : "sign-in");
                setNotice(null);
              }}
            >
              {mode === "sign-in" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
