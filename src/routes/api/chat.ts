import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { aiErrorMessage } from "@/lib/ai.server";
import { userFromRequest } from "@/lib/auth.server";

const bodySchema = z.object({
  threadId: z.string().uuid(),
  message: z.string().trim().min(1).max(8000),
});

function json(status: number, error: string) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function reply(message: string): string {
  const text = message.trim();
  const lower = text.toLowerCase();

  if (/^(hi|hello|hey|good morning|good afternoon)\b/.test(lower)) {
    return "Hello! I am WorkSmart AI, your workplace productivity assistant.\n\nI can help you:\n- Write a professional email\n- Summarise meeting notes\n- Plan and prioritise your tasks\n- Research a workplace topic\n\nWhat would you like help with today?";
  }

  if (lower.includes("thank")) {
    return "You are welcome. Let me know if you would like help with an email, meeting notes, task planning or research.";
  }

  if (lower.includes("email") || lower.includes("write to") || lower.includes("letter")) {
    return `Here is a draft you can edit:\n\nSubject: ${text.slice(0, 70)}\n\nDear Sir/Madam,\n\nI hope you are well. I am writing regarding the following:\n\n${text}\n\nPlease let me know if you require any further information. I look forward to your response.\n\nKind regards,\n[Your name]\n\nTip: You can also use the Smart Email Generator tool in the sidebar and choose a Formal, Friendly or Persuasive tone.`;
  }

  if (lower.includes("meeting") || lower.includes("summar")) {
    return "I can help summarise meeting notes into:\n- A short summary\n- Decisions made\n- Action items and who is responsible\n- Deadlines\n\nPaste your notes into the Meeting Notes Summarizer tool in the sidebar, or paste them here and include words like decided, agreed, action and deadline so I can organise them clearly.";
  }

  if (lower.includes("plan") || lower.includes("task") || lower.includes("schedule") || lower.includes("priorit")) {
    return "Here is a simple way to plan your day:\n\n1. List every task you must do today.\n2. Mark urgent and important tasks first.\n3. Do the hardest task in the morning.\n4. Group similar small tasks together.\n5. Leave short breaks between tasks.\n\nFor a full timetable, open the AI Task Planner in the sidebar, paste your tasks (one per line), and choose your start and end times.";
  }

  if (lower.includes("research") || lower.includes("what is") || lower.includes("explain") || lower.includes("how does")) {
    return `Here is a starting point for: ${text}\n\n- First, define exactly what you need to find out and why.\n- Compare at least two or three reliable sources or options.\n- Look at benefits, costs, risks and the effect on employees and customers.\n- Check facts and figures before using them in a final report.\n\nFor a structured brief, open the AI Research Assistant in the sidebar and enter your topic there.`;
  }

  if (lower.includes("productive") || lower.includes("productivity") || lower.includes("focus") || lower.includes("time management")) {
    return "Here are practical productivity tips:\n\n- Start the day by choosing your three most important tasks.\n- Work in focused blocks of 25 to 45 minutes, then take a short break.\n- Check email at set times instead of all day.\n- Write meeting decisions and action items down immediately.\n- End the day by planning tomorrow's first task.\n\nWhich of these would you like help applying to your work?";
  }

  if (lower.includes("who are you") || lower.includes("your name") || lower.includes("what can you do")) {
    return "I am WorkSmart AI, a workplace productivity assistant.\n\nMy tools are:\n- Smart Email Generator\n- Meeting Notes Summarizer\n- AI Task Planner\n- AI Research Assistant\n- AI Chatbot\n\nYou can open any of them from the sidebar.";
  }

  return `Thank you for your message: "${text}"\n\nHere is how I can help with that:\n- If you need writing help, tell me who it is for and the tone you want.\n- If it is about planning, list your tasks and deadlines.\n- If it is a research question, tell me the topic and what decision you must make.\n\nPlease add a little more detail, and remember to check AI-generated content before using it at work.`;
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

        const { data: thread } = await supabase
          .from("chat_threads")
          .select("id, title")
          .eq("id", threadId)
          .maybeSingle();
        if (!thread) return json(404, "This conversation no longer exists.");

        const { error: insertError } = await supabase
          .from("chat_messages")
          .insert({ thread_id: threadId, role: "user", content: message });
        if (insertError) return json(500, "Your message could not be saved.");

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
            try {
              const text = reply(message);
              for (const word of text.split(/(?<=\s)/)) {
                send({ t: "delta", v: word });
              }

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
