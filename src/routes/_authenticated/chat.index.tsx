import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { createThread, threadsQuery } from "@/hooks/use-threads";

export const Route = createFileRoute("/_authenticated/chat/")({
  component: ChatIndex,
});

// One creation at a time, so a re-run of the effect cannot make two empty conversations.
let creating: Promise<string> | null = null;

function ChatIndex() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const threads = useQuery(threadsQuery);

  useEffect(() => {
    if (!threads.data) return;
    const latest = threads.data[0];
    if (latest) {
      void navigate({ to: "/chat/$threadId", params: { threadId: latest.id }, replace: true });
      return;
    }
    creating ??= createThread().finally(() => {
      creating = null;
    });
    void creating
      .then(async (threadId) => {
        await queryClient.invalidateQueries({ queryKey: ["chat-threads"] });
        void navigate({ to: "/chat/$threadId", params: { threadId }, replace: true });
      })
      .catch(() => undefined);
  }, [threads.data, navigate, queryClient]);

  return (
    <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground" role="status">
      {threads.isError ? (
        "Your conversations could not be loaded."
      ) : (
        <>
          <Loader2 className="mr-2 size-4 animate-spin" /> Opening your conversation…
        </>
      )}
    </div>
  );
}
