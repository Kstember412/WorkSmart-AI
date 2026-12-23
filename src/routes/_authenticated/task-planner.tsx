import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { GenerateButton, OutputField, ToolPage } from "@/components/tool-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toolSearch, useToolOutput } from "@/hooks/use-tool-output";
import { planTasks } from "@/lib/ai.functions";
import type { ScheduleItem, TasksOutput } from "@/lib/tools";

const PRIORITIES = ["High", "Medium", "Low"] as const;

export const Route = createFileRoute("/_authenticated/task-planner")({
  validateSearch: toolSearch,
  head: () => ({
    meta: [
      { title: "AI Task Planner — WorkSmart AI" },
      { name: "description", content: "List your tasks and get a prioritised daily schedule you can edit." },
      { property: "og:title", content: "AI Task Planner — WorkSmart AI" },
      { property: "og:description", content: "List your tasks and get a prioritised daily schedule you can edit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TaskTool,
});

function TaskTool() {
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const run = useServerFn(planTasks);
  const [tasks, setTasks] = useState("");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("17:00");

  const tool = useToolOutput<TasksOutput, { tasks: string; start: string; end: string }>({
    tool: "tasks",
    id,
    generate: (data) => run({ data }),
    onGenerated: (newId) => void navigate({ to: ".", search: { id: newId }, replace: true }),
  });
  const output = tool.output;

  const updateRow = (index: number, patch: Partial<ScheduleItem>) => {
    if (!output) return;
    tool.edit({
      ...output,
      schedule: output.schedule.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    });
  };

  return (
    <ToolPage
      title="AI Task Planner"
      description="List everything on your plate and get a prioritised schedule for the day that you can adjust."
      generating={tool.generate.isPending}
      missing={tool.missing}
      emptyHint="Your prioritised daily schedule will appear here."
      dirty={tool.dirty}
      saving={tool.save.isPending}
      onSave={() => tool.save.mutate()}
      {...(output
        ? {
            copyText: output.schedule
              .map((row) => `${row.time} — ${row.task} [${row.priority}]${row.notes ? ` — ${row.notes}` : ""}`)
              .join("\n"),
          }
        : {})}
      input={
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            tool.generate.mutate({ tasks, start, end });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="tasks">Your tasks (one per line)</Label>
            <Textarea
              id="tasks"
              required
              minLength={3}
              maxLength={8000}
              rows={10}
              value={tasks}
              onChange={(event) => setTasks(event.target.value)}
              placeholder={"Finish Q3 report (due today)\nReply to client emails\nPrepare slides for Friday\nTeam stand-up at 10:00"}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="start">Day starts</Label>
              <Input id="start" type="time" required value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="end">Day ends</Label>
              <Input id="end" type="time" required value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
          </div>
          <GenerateButton pending={tool.generate.isPending}>Plan my day</GenerateButton>
        </form>
      }
      output={
        output ? (
          <div className="space-y-4">
            <OutputField
              id="overview"
              label="Approach"
              rows={2}
              value={output.overview}
              onChange={(overview) => tool.edit({ ...output, overview })}
            />
            <ol className="space-y-3" aria-label="Schedule">
              {output.schedule.map((row, index) => (
                <li
                  key={index}
                  className="grid gap-2 rounded-lg border border-border bg-muted/50 p-3 sm:grid-cols-[9.5rem_minmax(0,1fr)_7.5rem_auto]"
                >
                  <Input
                    aria-label={`Time for item ${index + 1}`}
                    value={row.time}
                    onChange={(e) => updateRow(index, { time: e.target.value })}
                    className="bg-background"
                  />
                  <Input
                    aria-label={`Task for item ${index + 1}`}
                    value={row.task}
                    onChange={(e) => updateRow(index, { task: e.target.value })}
                    className="bg-background font-medium"
                  />
                  <Select
                    value={row.priority}
                    onValueChange={(value) =>
                      updateRow(index, { priority: value as ScheduleItem["priority"] })
                    }
                  >
                    <SelectTrigger aria-label={`Priority for item ${index + 1}`} className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove item ${index + 1}`}
                    className="justify-self-end"
                    onClick={() =>
                      tool.edit({
                        ...output,
                        schedule: output.schedule.filter((_, i) => i !== index),
                      })
                    }
                  >
                    <Trash2 />
                  </Button>
                  <Input
                    aria-label={`Notes for item ${index + 1}`}
                    value={row.notes}
                    placeholder="Notes"
                    onChange={(e) => updateRow(index, { notes: e.target.value })}
                    className="bg-background text-muted-foreground sm:col-span-4"
                  />
                </li>
              ))}
            </ol>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                tool.edit({
                  ...output,
                  schedule: [...output.schedule, { time: "", task: "", priority: "Medium", notes: "" }],
                })
              }
            >
              <Plus /> Add item
            </Button>
          </div>
        ) : null
      }
    />
  );
}
