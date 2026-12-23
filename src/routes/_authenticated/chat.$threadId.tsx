import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Disclaimer } from "@/components/disclaimer";
import { LogoMark } from "@/components/logo";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/chat/$threadId")({
  component: ThreadPage,
});

function ThreadPage() {
  const { threadId } = Route.useParams();
  return <ChatWindow key={threadId} threadId={threadId} />;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}
type Status = "ready" | "submitted" | "streaming";

function ChatWindow({ threadId }: { threadId: string }) {
  const queryClient = useQueryClient();
  const composer = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [status, setStatus] = useState<Status>("ready");

  const history = useQuery({
    queryKey: ["chat-messages", threadId],
    gcTime: 0,
    queryFn: async () => {
      const { data: thread, error: threadError } = await supabase
        .from("chat_threads")
        .select("id")
        .eq("id", threadId)
        .maybeSingle();
      if (threadError) throw threadError;
      if (!thread) return null;
      const { data, error } = await supabase
        .from("chat_messages")
        .select("id, role, content")
        .eq("thread_id", threadId)
        .order("created_at")
        .limit(500);
      if (error) throw error;
      return data.map(
        (row): ChatMessage => ({
          id: row.id,
          role: row.role === "assistant" ? "assistant" : "user",
          content: row.content,
        }),
      );
    },
  });

  useEffect(() => {
    if (history.data && messages === null) setMessages(history.data);
  }, [history.data, messages]);

  const focusComposer = () => composer.current?.querySelector("textarea")?.focus();
  useEffect(() => {
    if (messages !== null && status === "ready") focusComposer();
  }, [messages === null, status]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || status !== "ready") return;
    const replyId = `reply-${Date.now()}`;
    setMessages((prev) => [...(prev ?? []), { id: `user-${Date.now()}`, role: "user", content: message }]);
    setStatus("submitted");

    const appendReply = (delta: string) =>
      setMessages((prev) => {
        const list = prev ?? [];
        const last = list[list.length - 1];
        if (last && last.id === replyId)
          return [...list.slice(0, -1), { ...last, content: last.content + delta }];
        return [...list, { id: replyId, role: "assistant", content: delta }];
      });

    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Please sign in again.");
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ threadId, message }),
      });
      if (!response.ok || !response.body) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "The assistant could not reply. Please try again.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finished = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line) continue;
          const event = JSON.parse(line) as { t: "delta" | "error" | "done"; v?: string };
          if (event.t === "delta" && event.v) {
            setStatus("streaming");
            appendReply(event.v);
          } else if (event.t === "error") {
            toast.error(event.v ?? "The assistant could not reply. Please try again.");
            finished = true;
          } else if (event.t === "done") {
            finished = true;
          }
        }
      }
      if (!finished) toast.error("The reply was cut off. Please try again.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The assistant could not reply.");
    } finally {
      setStatus("ready");
      void queryClient.invalidateQueries({ queryKey: ["chat-threads"] });
    }
  }

  if (history.isSuccess && history.data === null) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">
        This conversation could not be found.
        <Link to="/chat" className="font-medium text-primary-strong hover:underline">
          Go to your conversations
        </Link>
      </div>
    );
  }

  const list = messages ?? [];
  return (
    <>
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl">
          {history.isError ? (
            <p className="p-6 text-center text-sm text-destructive">
              This conversation could not be loaded.
            </p>
          ) : messages !== null && list.length === 0 ? (
            <ConversationEmptyState
              icon={<LogoMark className="size-12 rounded-xl" />}
              title="How can I help with your work today?"
              description="Ask for help with writing, planning, meetings or any work question."
            />
          ) : (
            list.map((message) => (
              <Message key={message.id} from={message.role}>
                <MessageContent className="group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground">
                  {message.role === "assistant" ? (
                    <MessageResponse>{message.content}</MessageResponse>
                  ) : (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  )}
                </MessageContent>
              </Message>
            ))
          )}
          {status === "submitted" ? (
            <Message from="assistant">
              <MessageContent>
                <Shimmer>Thinking…</Shimmer>
              </MessageContent>
            </Message>
          ) : null}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div ref={composer} className="mx-auto w-full max-w-3xl space-y-2 px-3 pb-3 sm:px-4">
        <PromptInput onSubmit={(message) => void send(message.text)}>
          <PromptInputTextarea
            autoFocus
            aria-label="Message"
            placeholder="Type your message…"
            disabled={messages === null}
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={status} disabled={status !== "ready" || messages === null} />
          </PromptInputFooter>
        </PromptInput>
        <Disclaimer />
      </div>
    </>
  );
}
