import { CalendarClock, FileText, Mail, MessageSquare, Search, type LucideIcon } from "lucide-react";

export const DISCLAIMER =
  "AI-generated content may require human review. Please check facts before sending.";

export type OutputTool = "email" | "meeting" | "tasks" | "research";

export const TOOLS = [
  {
    key: "email",
    title: "Smart Email Generator",
    short: "Draft an email in the right tone",
    url: "/email",
    icon: Mail,
  },
  {
    key: "meeting",
    title: "Meeting Notes Summarizer",
    short: "Turn notes into decisions and actions",
    url: "/meeting-notes",
    icon: FileText,
  },
  {
    key: "tasks",
    title: "AI Task Planner",
    short: "Build a prioritised daily schedule",
    url: "/task-planner",
    icon: CalendarClock,
  },
  {
    key: "research",
    title: "AI Research Assistant",
    short: "Get a summary, insights and next steps",
    url: "/research",
    icon: Search,
  },
  {
    key: "chat",
    title: "AI Chatbot",
    short: "Ask anything about your work",
    url: "/chat",
    icon: MessageSquare,
  },
] as const satisfies ReadonlyArray<{
  key: string;
  title: string;
  short: string;
  url: string;
  icon: LucideIcon;
}>;

export type ToolUrl = (typeof TOOLS)[number]["url"];

export const OUTPUT_TOOL_URL = {
  email: "/email",
  meeting: "/meeting-notes",
  tasks: "/task-planner",
  research: "/research",
} as const satisfies Record<OutputTool, ToolUrl>;

export function isOutputTool(value: string): value is OutputTool {
  return value === "email" || value === "meeting" || value === "tasks" || value === "research";
}

export interface EmailOutput {
  subject: string;
  body: string;
}
export interface MeetingOutput {
  summary: string;
  decisions: string;
  action_items: string;
  deadlines: string;
}
export interface ScheduleItem {
  time: string;
  task: string;
  priority: "High" | "Medium" | "Low";
  notes: string;
}
export interface TasksOutput {
  overview: string;
  schedule: ScheduleItem[];
}
export interface ResearchOutput {
  summary: string;
  insights: string;
  recommendations: string;
}

/** Today's Focus: the high-priority items of the latest plan, else its first items; at most three. */
export function pickFocus(schedule: ScheduleItem[], max = 3): ScheduleItem[] {
  const high = schedule.filter((item) => item.priority === "High");
  return (high.length > 0 ? high : schedule).slice(0, max);
}
