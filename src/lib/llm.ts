import Anthropic from "@anthropic-ai/sdk";

/** Which engine produced a generation. `template` means no model ran. */
export type Generator = "claude" | "ollama" | "template";

export interface JsonSchema {
  [key: string]: unknown;
  type: "object";
  properties: Record<string, unknown>;
  required: string[];
  additionalProperties: false;
}

export interface GenerateArgs {
  system: string;
  prompt: string;
  schema: JsonSchema;
  maxTokens?: number;
}

export interface GenerateResult<T> {
  data: T | null;
  generator: Generator;
  /** Set when a provider failed and the next one (or the template) took over. */
  warning: string | null;
}

const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-5";
const OLLAMA_HOST = process.env.OLLAMA_HOST ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "gpt-oss:20b-cloud";
const OLLAMA_TIMEOUT_MS = 240_000;

let anthropic: Anthropic | null = null;

export function hasClaudeKey(): boolean {
  return Boolean(
    process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN,
  );
}

/**
 * Provider order for this deployment.
 *
 * `LLM_PROVIDER` pins one engine (`claude` | `ollama` | `template`). Left unset,
 * we try Claude when a key exists and fall through to a local Ollama server,
 * so the app stays useful with no paid credentials at all.
 */
export function providerOrder(): Generator[] {
  const pinned = process.env.LLM_PROVIDER?.toLowerCase();
  if (pinned === "claude") return ["claude"];
  if (pinned === "ollama") return ["ollama"];
  if (pinned === "template") return [];

  const order: Generator[] = [];
  if (hasClaudeKey()) order.push("claude");
  order.push("ollama");
  return order;
}

/**
 * Run a structured generation through the first provider that works.
 *
 * Never throws: a caller that gets `data: null` falls back to its offline
 * template, and `warning` explains what went wrong so the UI can show it.
 */
export async function generateJson<T>(
  args: GenerateArgs,
): Promise<GenerateResult<T>> {
  const failures: string[] = [];

  for (const provider of providerOrder()) {
    try {
      const data =
        provider === "claude"
          ? await generateWithClaude<T>(args)
          : await generateWithOllama<T>(args);
      return {
        data,
        generator: provider,
        warning: failures.length ? failures.join(" ") : null,
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      failures.push(`${label(provider)} failed: ${trim(reason)}.`);
    }
  }

  return {
    data: null,
    generator: "template",
    warning: failures.length
      ? `${failures.join(" ")} Using the offline template instead.`
      : null,
  };
}

async function generateWithClaude<T>(args: GenerateArgs): Promise<T> {
  if (!hasClaudeKey()) throw new Error("no API key configured");
  if (!anthropic) anthropic = new Anthropic();

  const stream = anthropic.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: args.maxTokens ?? 32000,
    thinking: { type: "adaptive" },
    system: args.system,
    output_config: { format: { type: "json_schema", schema: args.schema } },
    messages: [{ role: "user", content: args.prompt }],
  });

  const message = await stream.finalMessage();

  if (message.stop_reason === "refusal") {
    throw new Error("the request was declined");
  }
  if (message.stop_reason === "max_tokens") {
    throw new Error("hit the token limit before finishing");
  }

  const text = message.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");

  if (!text.trim()) throw new Error("empty response");
  return JSON.parse(text) as T;
}

/**
 * Ollama's native chat endpoint.
 *
 * `format` constrains decoding for locally-run models, but Ollama Cloud models
 * ignore it and answer in markdown, so we also state the schema in the system
 * prompt and pull the JSON object out of whatever comes back. Belt and braces:
 * either mechanism alone leaves one of the two model kinds broken.
 */
async function generateWithOllama<T>(args: GenerateArgs): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT_MS);

  try {
    const res = await fetch(`${OLLAMA_HOST}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        format: args.schema,
        options: { temperature: 0.4 },
        messages: [
          {
            role: "system",
            content: `${args.system}\n\nRespond with a single JSON object and nothing else — no markdown, no code fences, no commentary. It must match this JSON Schema exactly:\n${JSON.stringify(args.schema)}`,
          },
          { role: "user", content: args.prompt },
        ],
      }),
    });

    const text = await res.text();
    if (!res.ok) {
      throw new Error(`${res.status} ${trim(text)}`);
    }

    const payload = JSON.parse(text) as {
      message?: { content?: string };
      error?: string;
    };
    if (payload.error) throw new Error(payload.error);

    const content = payload.message?.content?.trim();
    if (!content) throw new Error("empty response");

    return JSON.parse(extractJson(content)) as T;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`timed out after ${OLLAMA_TIMEOUT_MS / 1000}s`);
    }
    if (error instanceof TypeError) {
      throw new Error(
        `cannot reach ${OLLAMA_HOST} — start it with \`ollama serve\``,
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Pull the JSON object out of a model response that may be wrapped in code
 * fences or prose. Returns the input unchanged when it already looks like JSON,
 * so a well-behaved model pays nothing for this.
 */
function extractJson(raw: string): string {
  const text = raw.trim();
  if (text.startsWith("{")) return text;

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced?.[1]?.trim().startsWith("{")) return fenced[1].trim();

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end > start) return text.slice(start, end + 1);

  throw new Error(`no JSON object in response: ${trim(text, 80)}`);
}

function label(provider: Generator): string {
  return provider === "claude" ? "Claude" : provider === "ollama" ? "Ollama" : "Template";
}

function trim(message: string, max = 180): string {
  const clean = message.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}
