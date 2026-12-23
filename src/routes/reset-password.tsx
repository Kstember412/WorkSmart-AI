import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — WorkSmart AI" },
      { name: "description", content: "Choose a new password for your WorkSmart AI account." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Set a new password — WorkSmart AI" },
      { property: "og:description", content: "Choose a new password for your WorkSmart AI account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <div className="flex min-h-dvh items-center justify-center p-5">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 flex items-center gap-2.5 text-lg font-bold">
          <LogoMark /> WorkSmart AI
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Set a new password</h1>
        {ready ? (
          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              setBusy(true);
              void supabase.auth.updateUser({ password }).then(({ error }) => {
                setBusy(false);
                if (error) {
                  toast.error(error.message);
                  return;
                }
                toast.success("Password updated");
                void navigate({ to: "/dashboard" });
              });
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <Button type="submit" className="h-10 w-full" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : null} Update password
            </Button>
          </form>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            Open this page from the reset link in your email.{" "}
            <Link to="/auth" className="font-medium text-primary-strong hover:underline">
              Back to sign in
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
