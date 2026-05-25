import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

export type AdCopyPayload = {
  headline: string;
  subheadline?: string | null;
  cta?: string | null;
  caption?: string | null;
  primaryText?: string | null;
  hookAngle?: string | null;
};

export type PromptClient = {
  name: string;
  industry: string;
  brandColors: string[];
  fonts: string[];
  guidelinesText?: string | null;
  memoryInstructions?: string | null;
};

export async function generateWithGpt(params: {
  model?: string;
  system: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  temperature?: number;
  maxTokens?: number;
}) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await openai.chat.completions.create({
    model: params.model || "gpt-4o-mini",
    messages: [
      { role: "system", content: params.system },
      ...params.messages.map(m => ({ role: m.role, content: m.content })),
    ],
    temperature: params.temperature ?? 0.35,
    max_tokens: params.maxTokens || 4096,
  });

  return response.choices[0]?.message?.content?.trim() || "";
}

export function getGptModel(kind: "planning" | "small-edit") {
  if (kind === "small-edit") {
    return process.env.OPENAI_COPY_MODEL || "gpt-4o-mini";
  }
  return process.env.OPENAI_PLANNER_MODEL || "gpt-4o";
}

export function generateStrategy(params: Omit<Parameters<typeof generateWithGpt>[0], "model">) {
  return generateWithGpt({ ...params, model: getGptModel("planning") });
}

export function generateCopy(params: Omit<Parameters<typeof generateWithGpt>[0], "model">) {
  return generateWithGpt({ ...params, model: getGptModel("small-edit") });
}

export function parseAiJson<T>(content: string): T {
  let cleaned = content.trim();

  // Try to find markdown code fences anywhere in the string
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced) {
    cleaned = fenced[1].trim();
  }

  // If the string still doesn't start with '{' or '[', attempt to locate the first JSON object/array structure
  if (!cleaned.startsWith("{") && !cleaned.startsWith("[")) {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    const firstBracket = cleaned.indexOf("[");
    const lastBracket = cleaned.lastIndexOf("]");

    let startIdx = -1;
    let endIdx = -1;

    if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
      startIdx = firstBrace;
      endIdx = lastBrace;
    } else if (firstBracket !== -1) {
      startIdx = firstBracket;
      endIdx = lastBracket;
    }

    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      cleaned = cleaned.slice(startIdx, endIdx + 1);
    }
  }

  return JSON.parse(cleaned) as T;
}

export function buildAdCopyPayload(input: AdCopyPayload): AdCopyPayload {
  return {
    headline: input.headline,
    subheadline: input.subheadline || "",
    cta: input.cta || "",
    caption: input.caption || "",
    primaryText: input.primaryText || "",
    hookAngle: input.hookAngle || "",
  };
}

export function stringifyAiCopy(copy: unknown) {
  if (typeof copy === "string") return copy;
  return JSON.stringify(copy, null, 2);
}

export function buildGptImagePromptMessages(input: {
  workflow: "campaign" | "organic" | "idea" | "carousel" | "google-display";
  sourceBrief: string;
  aiCopy: unknown;
  client: PromptClient;
  dimension?: string | null;
  platform?: string | null;
  purpose?: string | null;
  visualDirection?: string | null;
  complianceNotes?: string | null;
}): ChatCompletionMessageParam[] {
  return [
    {
      role: "system",
      content: [
        "You are a GPT image prompt engineer for an internal agency creative tool.",
        "The strategy and ad/social copy have already been written. Your only job is to convert that copy into the final image-generation prompt.",
        "Return only JSON with this shape: { \"prompt\": \"single complete production-ready image prompt\" }.",
        "Do not add markdown fences. Do not generate ad copy. Do not contradict the generated copy.",
      ].join("\n"),
    },
    {
      role: "user",
      content: [
        `Workflow: ${input.workflow}`,
        `Source brief: ${input.sourceBrief}`,
        "",
        "Client brand kit:",
        `Client: ${input.client.name}. Industry: ${input.client.industry}.`,
        `Allowed brand colors: ${input.client.brandColors.join(", ") || "client brand colors only"}.`,
        `Allowed fonts: ${input.client.fonts.join(", ") || "client brand fonts only"}.`,
        input.client.guidelinesText ? `Guidelines: ${input.client.guidelinesText}.` : null,
        input.client.memoryInstructions ? `Client memory: ${input.client.memoryInstructions}.` : null,
        input.dimension ? `Dimension: ${input.dimension}.` : null,
        input.platform ? `Platform: ${input.platform}.` : null,
        input.purpose ? `Purpose: ${input.purpose}.` : null,
        input.visualDirection ? `Visual direction: ${input.visualDirection}.` : null,
        input.complianceNotes ? `Compliance notes: ${input.complianceNotes}.` : null,
        "",
        "Generated copy:",
        stringifyAiCopy(input.aiCopy),
        "",
        "Write a single image-generation prompt for gpt-image-2. It must embed the generated copy, preserve brand colors/fonts, avoid unsupported claims, keep text readable, and include safe margins.",
        "Return only JSON.",
      ]
        .filter(Boolean)
        .join("\n"),
    },
  ];
}

export async function generateGptImagePrompt(input: Parameters<typeof buildGptImagePromptMessages>[0]) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await openai.chat.completions.create({
    model: process.env.OPENAI_PROMPT_MODEL || process.env.OPENAI_PLANNER_MODEL || "gpt-4o-mini",
    messages: buildGptImagePromptMessages(input),
    response_format: { type: "json_object" },
    temperature: 0.35,
  });
  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("GPT did not return an image prompt.");
  }
  const parsed = JSON.parse(content) as { prompt?: string };
  if (!parsed.prompt?.trim()) {
    throw new Error("GPT did not return a valid image prompt.");
  }
  return parsed.prompt.trim();
}
