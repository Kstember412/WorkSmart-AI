import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { GenerateButton, OutputField, ToolPage } from "@/components/tool-page";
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
import { generateEmail } from "@/lib/ai.functions";
import type { EmailOutput } from "@/lib/tools";

const TONES = ["Formal", "Friendly", "Persuasive"] as const;
type Tone = (typeof TONES)[number];

export const Route = createFileRoute("/_authenticated/email")({
  validateSearch: toolSearch,
  head: () => ({
    meta: [
      { title: "Smart Email Generator — WorkSmart AI" },
      { name: "description", content: "Describe the purpose, pick a tone and get an editable email draft." },
      { property: "og:title", content: "Smart Email Generator — WorkSmart AI" },
      { property: "og:description", content: "Describe the purpose, pick a tone and get an editable email draft." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EmailTool,
});

function EmailTool() {
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const run = useServerFn(generateEmail);
  const [purpose, setPurpose] = useState("");
  const [recipient, setRecipient] = useState("");
  const [tone, setTone] = useState<Tone>("Formal");

  const tool = useToolOutput<EmailOutput, { purpose: string; recipient: string; tone: Tone }>({
    tool: "email",
    id,
    generate: (data) => run({ data }),
    onGenerated: (newId) => void navigate({ to: ".", search: { id: newId }, replace: true }),
  });
  const output = tool.output;

  return (
    <ToolPage
      title="Smart Email Generator"
      description="Describe what the email is for, choose a tone, and edit the draft before you send it."
      generating={tool.generate.isPending}
      missing={tool.missing}
      emptyHint="Your email draft will appear here, ready to edit."
      dirty={tool.dirty}
      saving={tool.save.isPending}
      onSave={() => tool.save.mutate()}
      {...(output ? { copyText: `Subject: ${output.subject}\n\n${output.body}` } : {})}
      input={
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            tool.generate.mutate({ purpose, recipient, tone });
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="purpose">Purpose of the email</Label>
            <Textarea
              id="purpose"
              required
              minLength={3}
              maxLength={4000}
              rows={6}
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
              placeholder="e.g. Ask the client to move Thursday's review to next week because the report is delayed"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="recipient">Recipient (optional)</Label>
            <Input
              id="recipient"
              maxLength={200}
              value={recipient}
              onChange={(event) => setRecipient(event.target.value)}
              placeholder="e.g. Priya, client project lead"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tone">Tone</Label>
            <Select value={tone} onValueChange={(value) => setTone(value as Tone)}>
              <SelectTrigger id="tone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TONES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <GenerateButton pending={tool.generate.isPending}>Generate email</GenerateButton>
        </form>
      }
      output={
        output ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={output.subject}
                onChange={(event) => tool.edit({ ...output, subject: event.target.value })}
              />
            </div>
            <OutputField
              id="body"
              label="Email draft"
              rows={16}
              value={output.body}
              onChange={(body) => tool.edit({ ...output, body })}
            />
          </div>
        ) : null
      }
    />
  );
}
