import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { aiErrorMessage, generateStructured } from "./ai.server";
import type { EmailOutput, MeetingOutput, OutputTool, ResearchOutput, TasksOutput } from "./tools";

type Result<T> = { ok: true; id: string; content: T } | { ok: false; error: string };

const str = { type: "string" } as const;
function objectSchema(properties: Record<string, unknown>) {
  return {
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

const emailShape = z.object({ subject: z.string(), body: z.string() });
const meetingShape = z.object({
  summary: z.string(),
  decisions: z.string(),
  action_items: z.string(),
  deadlines: z.string(),
});
const tasksShape = z.object({
  overview: z.string(),
  schedule: z.array(
    z.object({
      time: z.string(),
      task: z.string(),
      priority: z.enum(["High", "Medium", "Low"]),
      notes: z.string(),
    }),
  ),
});
const researchShape = z.object({
  summary: z.string(),
  insights: z.string(),
  recommendations: z.string(),
});

async function run<T>(
  context: { supabase: SupabaseClient<Database> },
  tool: OutputTool,
  title: string,
  generate: () => Promise<T>,
): Promise<Result<T>> {
  let content: T;
  try {
    content = await generate();
  } catch (err) {
    return { ok: false, error: aiErrorMessage(err) };
  }
  const { data, error } = await context.supabase
    .from("outputs")
    .insert({ tool, title: title.slice(0, 120), content: content as unknown as NonNullable<Json> })
    .select("id")
    .single();
  if (error || !data) {
    console.error("saving output failed", error);
    return { ok: false, error: "The result was generated but could not be saved. Please try again." };
  }
  return { ok: true, id: data.id, content };
}

const PLAIN = "Write in plain text without markdown symbols such as ** or #.";

export const generateEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        purpose: z.string().trim().min(3).max(4000),
        recipient: z.string().trim().max(200),
        tone: z.enum(["Formal", "Friendly", "Persuasive"]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<Result<EmailOutput>> =>
    run(context, "email", data.purpose, async () =>
      emailShape.parse(
        await generateStructured({
          name: "email_draft",
          schema: objectSchema({ subject: str, body: str }),
          instructions: `You write workplace emails. Write one complete, ready-to-send email in a ${data.tone} tone. The body starts with a greeting and ends with a sign-off, using [Your name] where the sender's name goes. Never invent facts, dates or figures that the user did not give; use a [placeholder] in square brackets instead. ${PLAIN}`,
          input: `Purpose of the email:\n${data.purpose}\n\nRecipient: ${data.recipient || "not specified"}\nTone: ${data.tone}`,
        }),
      ),
    ),
  );

export const summarizeMeeting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ notes: z.string().trim().min(10).max(30000) }).parse(d))
  .handler(async ({ data, context }): Promise<Result<MeetingOutput>> =>
    run(context, "meeting", data.notes.split("\n")[0] ?? "Meeting notes", async () =>
      meetingShape.parse(
        await generateStructured({
          name: "meeting_summary",
          schema: objectSchema({ summary: str, decisions: str, action_items: str, deadlines: str }),
          instructions: `You summarise meeting notes for a workplace team. Use only what the notes say. "summary" is a short paragraph. "decisions", "action_items" and "deadlines" are lists with one item per line, each line starting with "- ". Action items name the owner when the notes give one. Deadlines pair each date or time limit with what is due. When a section has nothing, write "None mentioned in the notes." ${PLAIN}`,
          input: `Meeting notes:\n${data.notes}`,
        }),
      ),
    ),
  );

export const planTasks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        tasks: z.string().trim().min(3).max(8000),
        start: z.string().regex(/^\d{2}:\d{2}$/),
        end: z.string().regex(/^\d{2}:\d{2}$/),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<Result<TasksOutput>> =>
    run(context, "tasks", data.tasks.split("\n")[0] ?? "Task plan", async () =>
      tasksShape.parse(
        await generateStructured({
          name: "daily_schedule",
          schema: objectSchema({
            overview: str,
            schedule: {
              type: "array",
              items: objectSchema({
                time: str,
                task: str,
                priority: { type: "string", enum: ["High", "Medium", "Low"] },
                notes: str,
              }),
            },
          }),
          instructions: `You plan a working day. Turn the user's tasks into a prioritised schedule between ${data.start} and ${data.end}, in time order. Put urgent and important work first, group similar tasks, and include short breaks and a lunch break when the day is long enough. "time" is a range such as "09:00 – 09:45". "notes" is one short tip or the reason for the priority. "overview" is one or two sentences on the approach. Keep every task the user listed. ${PLAIN}`,
          input: `Tasks:\n${data.tasks}\n\nWorking hours: ${data.start} to ${data.end}`,
        }),
      ),
    ),
  );

export const researchTopic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ topic: z.string().trim().min(3).max(2000) }).parse(d))
  .handler(async ({ data, context }): Promise<Result<ResearchOutput>> =>
    run(context, "research", data.topic, async () =>
      researchShape.parse(
        await generateStructured({
          name: "research_brief",
          schema: objectSchema({ summary: str, insights: str, recommendations: str }),
          instructions: `You are a research assistant for workplace decisions. Answer from your general knowledge; you cannot browse the web, so do not cite sources or give precise statistics you are unsure of, and say so when something should be verified. "summary" is one or two short paragraphs. "insights" and "recommendations" are lists with one item per line, each line starting with "- ", four to six items each. ${PLAIN}`,
          input: `Research topic:\n${data.topic}`,
        }),
      ),
    ),
  );
