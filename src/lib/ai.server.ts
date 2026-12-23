import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
} from "@lovable.dev/ai-gateway";

/** Runs a structured generation to its end and returns the parsed JSON. */
export async function generateStructured(opts: {
  instructions: string;
  input: string;
  name: string;
  schema: Record<string, unknown>;
}): Promise<unknown> {
  const stream = await streamResponse({
    model: "openai/gpt-6.1-sol",
    instructions: opts.instructions,
    input: [{ role: "user", content: opts.input }],
    text: {
      format: { type: "json_schema", name: opts.name, schema: opts.schema, strict: true },
    },
  });
  let text = "";
  let completed = false;
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
    else if (event.type === "response.completed") completed = true;
  }
  if (!completed || !text) throw new Error("The AI did not finish its answer.");
  return JSON.parse(text) as unknown;
}

export function aiErrorMessage(err: unknown): string {
  if (err instanceof GatewayError) {
    console.error("AI gateway error", err.code, err.httpStatus, err.ids);
    if (err.remote?.code === "content_filter")
      return "The AI could not answer this request. Please rephrase it and try again.";
    if (err instanceof PaymentRequiredError)
      return "AI usage credits have run out for this workspace. Please add credits and try again.";
    if (err instanceof RateLimitError)
      return "The AI is busy right now. Please wait a moment and try again.";
    return "The AI service could not complete this request. Please try again.";
  }
  console.error(err);
  return "Something went wrong while generating. Please try again.";
}
