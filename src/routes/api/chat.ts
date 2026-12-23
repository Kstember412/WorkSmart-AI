import { createFileRoute } from "@tanstack/react-router";
import { streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { aiErrorMessage } from "@/lib/ai.server";
import { userFromRequest } from "@/lib/auth.server";

const bodySchema = z.object({
  threadId: z.string().uuid(),
  message: z.string().trim().min(1).max(8000),
});

const INSTRUCTIONS =
  "You are WorkSmart AI, a friendly workplace productivity assistant. Help with writing, planning, meetings, research and everyday work questions. Be concise and practical, and use markdown lists or short headings when they make an answer easier to scan. Say when you are unsure and never invent facts.";

function json(status: number, error: string) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await userFromRequest(request);
        if (!auth) return json(401, "Please sign in again.");
        const parsed = bodySchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json(400, "That message could not be sent.");
        const { threadId, message } = parsed.data;
        const { supabase } = auth;

        // RLS only returns the thread to its owner.
        const { data: thread } = await supabase
          .from("chat_threads")
          .select("id, title")
          .eq("id", threadId)
          .maybeSingle();
        if (!thread) return json(404, "This conversation no longer exists.");

        const { data: history, error: historyError } = await supabase
          .from("chat_messages")
          .select("role, content")
          .eq("thread_id", threadId)
          .order("created_at", { ascending: false })
          .limit(60);
        if (historyError) return json(500, "The conversation could not be loaded.");

        const { error: insertError } = await supabase
          .from("chat_messages")
          .insert({ thread_id: threadId, role: "user", content: message });
        if (insertError) return json(500, "Your message could not be saved.");

        const input = [
          ...(history ?? []).reverse().map((m) => ({
            role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
            content: m.content,
          })),
          { role: "user" as const, content: message },
        ];

        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            const send = (payload: { t: "delta" | "error" | "done"; v?: string }) => {
              try {
                controller.enqueue(encoder.encode(JSON.stringify(payload) + "\n"));
              } catch {
                // The reader left; keep going so the finished answer is still saved.
              }
            };
            let text = "";
            let completed = false;
            try {
              const stream = await streamResponse({
                model: "openai/gpt-6.1-sol",
                instructions: INSTRUCTIONS,
                input,
              });
              for await (const event of stream) {
                if (event.type === "response.output_text.delta") {
                  text += event.delta;
                  send({ t: "delta", v: event.delta });
                } else if (event.type === "response.completed") {
                  completed = true;
                }
              }
              if (!completed || !text) throw new Error("The AI did not finish its answer.");

              const { error: saveError } = await supabase
                .from("chat_messages")
                .insert({ thread_id: threadId, role: "assistant", content: text });
              if (saveError) {
                console.error("saving reply failed", saveError);
                send({ t: "error", v: "The reply could not be saved to this conversation." });
              }
              const title =
                thread.title === "New conversation"
                  ? message.replace(/\s+/g, " ").slice(0, 60)
                  : thread.title;
              const { error: threadError } = await supabase
                .from("chat_threads")
                .update({ title, updated_at: new Date().toISOString() })
                .eq("id", threadId);
              if (threadError) console.error("updating conversation failed", threadError);
              send({ t: "done" });
            } catch (err) {
              send({ t: "error", v: aiErrorMessage(err) });
            } finally {
              try {
                controller.close();
              } catch {
                // already closed
              }
            }
          },
        });

        return new Response(body, {
          headers: {
            "content-type": "application/x-ndjson; charset=utf-8",
            "cache-control": "no-store",
          },
        });
      },
    },
  },
});
