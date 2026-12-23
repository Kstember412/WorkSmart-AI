import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { GenerateButton, OutputField, ToolPage } from "@/components/tool-page";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toolSearch, useToolOutput } from "@/hooks/use-tool-output";
import { summarizeMeeting } from "@/lib/ai.functions";
import type { MeetingOutput } from "@/lib/tools";

export const Route = createFileRoute("/_authenticated/meeting-notes")({
  validateSearch: toolSearch,
  head: () => ({
    meta: [
      { title: "Meeting Notes Summarizer — WorkSmart AI" },
      { name: "description", content: "Paste meeting notes and get a summary, decisions, action items and deadlines." },
      { property: "og:title", content: "Meeting Notes Summarizer — WorkSmart AI" },
      { property: "og:description", content: "Paste meeting notes and get a summary, decisions, action items and deadlines." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MeetingTool,
});

function MeetingTool() {
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const run = useServerFn(summarizeMeeting);
  const [notes, setNotes] = useState("");

  const tool = useToolOutput<MeetingOutput, { notes: string }>({
    tool: "meeting",
    id,
    generate: (data) => run({ data }),
    onGenerated: (newId) => void navigate({ to: ".", search: { id: newId }, replace: true }),
  });
  const output = tool.output;

  return (
    <ToolPage
      title="Meeting Notes Summarizer"
      description="Paste your raw notes and get the summary, decisions, action items and deadlines in boxes you can edit."
      generating={tool.generate.isPending}
      missing={tool.missing}
      emptyHint="The summary, decisions, action items and deadlines will appear here."
      dirty={tool.dirty}
      saving={tool.save.isPending}
      onSave={() => tool.save.mutate()}
      {...(output
        ? {
            copyText: `Summary\n${output.summary}\n\nDecisions\n${output.decisions}\n\nAction items\n${output.action_items}\n\nDeadlines\n${output.deadlines}`,
          }
        : {})}
      input={
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            tool.generate.mutate({ notes });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="notes">Meeting notes</Label>
            <Textarea
              id="notes"
              required
              minLength={10}
              maxLength={30000}
              rows={14}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Paste your meeting notes or transcript here…"
            />
          </div>
          <GenerateButton pending={tool.generate.isPending}>Summarize notes</GenerateButton>
        </form>
      }
      output={
        output ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <OutputField
              id="summary"
              label="Summary"
              className="sm:col-span-2"
              value={output.summary}
              onChange={(summary) => tool.edit({ ...output, summary })}
            />
            <OutputField
              id="decisions"
              label="Decisions"
              rows={7}
              value={output.decisions}
              onChange={(decisions) => tool.edit({ ...output, decisions })}
            />
            <OutputField
              id="action-items"
              label="Action items"
              rows={7}
              value={output.action_items}
              onChange={(action_items) => tool.edit({ ...output, action_items })}
            />
            <OutputField
              id="deadlines"
              label="Deadlines"
              className="sm:col-span-2"
              rows={4}
              value={output.deadlines}
              onChange={(deadlines) => tool.edit({ ...output, deadlines })}
            />
          </div>
        ) : null
      }
    />
  );
}
