import { Link, Outlet, createFileRoute, useNavigate, useParams } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquarePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createThread, threadsQuery } from "@/hooks/use-threads";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [
      { title: "AI Chatbot — WorkSmart AI" },
      { name: "description", content: "Chat with an AI assistant about your work, across saved conversations." },
      { property: "og:title", content: "AI Chatbot — WorkSmart AI" },
      { property: "og:description", content: "Chat with an AI assistant about your work, across saved conversations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatLayout,
});

function ChatLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const activeId = useParams({ strict: false, select: (params) => params.threadId });
  const threads = useQuery(threadsQuery);

  const create = useMutation({
    mutationFn: createThread,
    onSuccess: async (threadId) => {
      await queryClient.invalidateQueries({ queryKey: ["chat-threads"] });
      void navigate({ to: "/chat/$threadId", params: { threadId } });
    },
    onError: () => toast.error("A new conversation could not be started."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("chat_threads").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: ["chat-threads"] });
      if (id === activeId) void navigate({ to: "/chat" });
    },
    onError: () => toast.error("That conversation could not be deleted."),
  });

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col md:flex-row">
      <aside
        aria-label="Conversations"
        className="flex shrink-0 flex-col gap-2 border-b border-border bg-muted/40 p-2 md:w-64 md:border-b-0 md:border-r md:p-3"
      >
        <Button
          type="button"
          className="w-full"
          disabled={create.isPending}
          onClick={() => create.mutate()}
        >
          <MessageSquarePlus /> New conversation
        </Button>
        <ul className="flex gap-2 overflow-x-auto md:min-h-0 md:flex-1 md:flex-col md:gap-1 md:overflow-y-auto md:overflow-x-hidden">
          {threads.data?.map((thread) => (
            <li
              key={thread.id}
              className={cn(
                "grid w-44 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center rounded-md border border-border bg-background md:w-auto md:border-transparent md:bg-transparent",
                thread.id === activeId && "border-primary bg-accent md:border-transparent md:bg-accent",
              )}
            >
              <Link
                to="/chat/$threadId"
                params={{ threadId: thread.id }}
                className="truncate px-2.5 py-2 text-sm"
                aria-current={thread.id === activeId ? "page" : undefined}
              >
                {thread.title}
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete conversation ${thread.title}`}
                disabled={remove.isPending}
                onClick={() => remove.mutate(thread.id)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Outlet />
      </div>
    </div>
  );
}
