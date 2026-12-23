import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useProfile } from "@/hooks/use-profile";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile — WorkSmart AI" },
      { name: "description", content: "Set the name shown in WorkSmart AI." },
      { property: "og:title", content: "Profile — WorkSmart AI" },
      { property: "og:description", content: "Set the name shown in WorkSmart AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const profile = useProfile(user.id);
  const [name, setName] = useState("");

  useEffect(() => {
    if (profile.data) setName(profile.data.displayName);
  }, [profile.data]);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, display_name: name.trim(), updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
      toast.success("Profile saved");
    },
    onError: () => toast.error("Your profile could not be saved. Please try again."),
  });

  return (
    <div className="mx-auto w-full max-w-xl p-4 sm:p-6 lg:p-8">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Profile</h1>
      <p className="mt-1 text-sm text-muted-foreground">This name is shown in the app.</p>
      <form
        className="mt-6 space-y-4 rounded-xl border border-border bg-card p-4 shadow-card sm:p-5"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="display-name">Display name</Label>
          <Input
            id="display-name"
            maxLength={80}
            value={name}
            disabled={profile.isLoading}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" value={user.email} readOnly disabled />
        </div>
        <Button type="submit" disabled={save.isPending || profile.isLoading}>
          {save.isPending ? <Loader2 className="animate-spin" /> : null}
          Save profile
        </Button>
      </form>
    </div>
  );
}
