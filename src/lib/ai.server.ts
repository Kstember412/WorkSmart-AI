export function aiErrorMessage(err: unknown): string {
  console.error(err);
  return "Something went wrong while generating this. Please try again.";
}

function section(input: string, start: string, end?: string): string {
  const from = input.indexOf(start);
  if (from === -1) return "";
  const rest = input.slice(from + start.length);
  if (!end) return rest.trim();
  const to = rest.indexOf(end);
  return (to === -1 ? rest : rest.slice(0, to)).trim();
}

function cleanLines(text: string): string[] {
  return text.split("\n").map((l) => l.replace(/^[-•\d.)\s]+/, "").trim()).filter(Boolean);
}

function sentences(text: string): string[] {
  return text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.length > 15);
}

function bullets(items: string[]): string {
  return items.length ? items.map((i) => `- ${i}`).join("\n") : "None mentioned in the notes.";
}

function minutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function clock(total: number): string {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export async function generateStructured(options: {
  name: string;
  schema: Record<string, unknown>;
  instructions: string;
  input: string;
}): Promise<unknown> {
  const { name, input } = options;

  if (name === "email_draft") {
    const purpose = section(input, "Purpose of the email:", "Recipient:");
    const recipient = section(input, "Recipient:", "Tone:");
    const tone = section(input, "Tone:") || "Formal";
    const who = recipient && recipient !== "not specified" ? recipient : "Sir/Madam";
    const short = purpose.replace(/\s+/g, " ").slice(0, 70);
    const subject = short.charAt(0).toUpperCase() + short.slice(1);
    const opening =
      tone === "Friendly"
        ? "I hope you are well. I am writing to you regarding the following:"
        : tone === "Persuasive"
          ? "I am writing because I believe the following will be of real value to you:"
          : "I am writing to you regarding the following matter:";
    const closing =
      tone === "Friendly"
        ? "Please let me know what you think. Looking forward to hearing from you."
        : tone === "Persuasive"
          ? "I would appreciate the opportunity to discuss this further at your convenience. Please let me know a suitable time."
          : "Please let me know if you require any further information. I look forward to your response.";
    return {
      subject,
      body: `Dear ${who},\n\n${opening}\n\n${purpose}\n\n${closing}\n\nKind regards,\n[Your name]`,
    };
  }

  if (name === "meeting_summary") {
    const notes = section(input, "Meeting notes:");
    const lines = cleanLines(notes);
    const sents = sentences(notes);
    const pick = (words: string[]) =>
      lines.filter((l) => words.some((w) => l.toLowerCase().includes(w)));
    return {
      summary: (sents.slice(0, 3).join(" ") || lines.slice(0, 3).join(". ")).slice(0, 800),
      decisions: bullets(pick(["decided", "decision", "agreed", "approved", "will go with"])),
      action_items: bullets(pick(["action", "will ", "must", "assign", "responsible", "follow up", "prepare", "send"])),
      deadlines: bullets(pick(["deadline", "due", "by monday", "by tuesday", "by wednesday", "by thursday", "by friday", "by next", "tomorrow"])),
    };
  }

  if (name === "daily_schedule") {
    const tasksText = section(input, "Tasks:", "Working hours:");
    const hours = section(input, "Working hours:");
    const match = hours.match(/(\d{2}:\d{2}) to (\d{2}:\d{2})/);
    const start = match ? minutes(match[1]) : 9 * 60;
    const end = match ? minutes(match[2]) : 17 * 60;
    let tasks = cleanLines(tasksText);
    if (tasks.length === 1) tasks = tasks[0].split(",").map((t) => t.trim()).filter(Boolean);
    const urgent = (t: string) => /urgent|important|deadline|today|asap|meeting/i.test(t);
    tasks = [...tasks].sort((a, b) => Number(urgent(b)) - Number(urgent(a)));
    const total = Math.max(end - start, 60);
    const slot = Math.max(30, Math.floor(total / Math.max(tasks.length, 1) / 15) * 15);
    let cursor = start;
    const schedule = tasks.map((task, i) => {
      const item = {
        time: `${clock(cursor)} - ${clock(Math.min(cursor + slot, end))}`,
        task: task.charAt(0).toUpperCase() + task.slice(1),
        priority: urgent(task) || i === 0 ? "High" : i < tasks.length - 1 ? "Medium" : "Low",
        notes: urgent(task) ? "Urgent or time-sensitive, so it is scheduled first." : "Focus on this task only, then take a short break.",
      };
      cursor += slot;
      return item;
    });
    return {
      overview: `Your ${tasks.length} task(s) have been prioritised between ${clock(start)} and ${clock(end)}, with urgent and important work scheduled first.`,
      schedule,
    };
  }

  if (name === "research_brief") {
    const topic = section(input, "Research topic:");
    return {
      summary: `${topic} is an important workplace topic. This brief gives an overview of what it involves, why it matters for a team or business, and what should be considered before making a decision. Please verify specific facts, figures and current information from a reliable source before using this in a final report.`,
      insights: bullets([
        `Define the goal clearly: what problem should ${topic} solve, and how will success be measured?`,
        "Consider the costs, time and skills needed, not only the benefits.",
        "Look at how it affects employees, customers and day-to-day workflow.",
        "Check risks such as data privacy, security and reliability before adopting it.",
        "Start small with a pilot, measure the results, then expand if it works.",
      ]),
      recommendations: bullets([
        "Research two or three options and compare them in a simple table.",
        "Speak to the people who will use it every day before deciding.",
        "Set a budget and a deadline for the pilot phase.",
        "Review the results after the pilot and document lessons learned.",
      ]),
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}
