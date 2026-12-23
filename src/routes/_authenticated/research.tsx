import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { GenerateButton, OutputField, ToolPage } from "@/components/tool-page";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toolSearch, useToolOutput } from "@/hooks/use-tool-output";
import { researchTopic } from "@/lib/ai.functions";
import type { ResearchOutput } from "@/lib/tools";

export const Route = createFileRoute("/_authenticated/research")({
  validateSearch: toolSearch,
  head: () => ({
    meta: [
      { title: "AI Research Assistant — WorkSmart AI" },
      { name: "description", content: "Enter a topic and get an editable summary, insights and recommendations." },
      { property: "og:title", content: "AI Research Assistant — WorkSmart AI" },
      { property: "og:description", content: "Enter a topic and get an editable summary, insights and recommendations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResearchTool,
});

function ResearchTool() {
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const run = useServerFn(researchTopic);
  const [topic, setTopic] = useState("");

  const tool = useToolOutput<ResearchOutput, { topic: string }>({
    tool: "research",
    id,
    generate: (data) => run({ data }),
    onGenerated: (newId) => void navigate({ to: ".", search: { id: newId }, replace: true }),
  });
  const output = tool.output;

  return (
    <ToolPage
      title="AI Research Assistant"
      description="Enter a topic or question and get a summary, key insights and recommendations you can edit."
      generating={tool.generate.isPending}
      missing={tool.missing}
      emptyHint="The summary, insights and recommendations will appear here."
      dirty={tool.dirty}
      saving={tool.save.isPending}
      onSave={() => tool.save.mutate()}
      {...(output
        ? {
            copyText: `Summary\n${output.summary}\n\nInsights\n${output.insights}\n\nRecommendations\n${output.recommendations}`,
          }
        : {})}
      input={
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            tool.generate.mutate({ topic });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="topic">Topic or question</Label>
            <Textarea
              id="topic"
              required
              minLength={3}
              maxLength={2000}
              rows={6}
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="e.g. How can a 20-person team run effective hybrid meetings?"
            />
          </div>
          <GenerateButton pending={tool.generate.isPending}>Research topic</GenerateButton>
        </form>
      }
      output={
        output ? (
          <div className="space-y-4">
            <OutputField
              id="summary"
              label="Summary"
              rows={7}
              value={output.summary}
              onChange={(summary) => tool.edit({ ...output, summary })}
            />
            <OutputField
              id="insights"
              label="Insights"
              rows={8}
              value={output.insights}
              onChange={(insights) => tool.edit({ ...output, insights })}
            />
            <OutputField
              id="recommendations"
              label="Recommendations"
              rows={8}
              value={output.recommendations}
              onChange={(recommendations) => tool.edit({ ...output, recommendations })}
            />
          </div>
        ) : null
      }
    />
  );
}
