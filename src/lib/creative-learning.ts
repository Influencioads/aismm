import fs from "node:fs/promises";
import OpenAI from "openai";
import { CREATIVE_ORIGINALITY_POLICY, ORIGINALITY_NEGATIVE_PROMPTS } from "./creative-originality";

export function fallbackLearningAnalysis(input: { industry: string; platform: string; purpose: string; notes?: string | null }) {
  const platform = input.platform || "All";
  const purpose = input.purpose || "General";
  return {
    analysis: {
      summary: `Internal ${input.industry} creative reference for ${platform} / ${purpose}.`,
      dominantColors: ["extract from image during visual review"],
      fontStyle: "clean, readable, brand-safe typography",
      layoutStructure: "clear hero area, copy area, CTA area, logo area",
      textHierarchy: "headline first, offer second, CTA third",
      platformSuitability: platform,
    },
    visualRules: [
      "Keep text away from busy image areas and maintain clear safe margins.",
      "Use strong offer hierarchy with headline, price/benefit, and CTA separated by visible spacing.",
      "Keep logo visible but secondary to the main campaign hook.",
    ],
    promptRules: [
      `Design for ${platform} with ${purpose} intent and industry-safe claims.`,
      "Ask for clean gaps around headline, offer, CTA, and logo.",
      "Use learned layout as inspiration only, not as an exact copy.",
      "Extract reusable guidance that increases future originality rather than cloning the reference.",
    ],
    mistakes: [
      "Avoid crowded text blocks.",
      "Avoid low contrast between text and background.",
      "Avoid unsafe edge placement for platform crops.",
      ORIGINALITY_NEGATIVE_PROMPTS,
    ],
    confidence: 0.7,
  };
}

export async function analyzeCreativeImage(input: {
  filePath: string;
  mimeType: string;
  industry: string;
  platform: string;
  purpose: string;
  notes?: string | null;
}) {
  if (!process.env.OPENAI_API_KEY) {
    return fallbackLearningAnalysis(input);
  }
  try {
    const bytes = await fs.readFile(input.filePath);
    const dataUrl = `data:${input.mimeType};base64,${bytes.toString("base64")}`;
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            `You are an internal agency creative director. Analyze uploaded ad/social creatives for reusable design and prompt guidance across the entire software. Return strict JSON only.\n${CREATIVE_ORIGINALITY_POLICY}`,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text:
                `Analyze this ${input.industry} creative for ${input.platform} / ${input.purpose}. Notes: ${input.notes || "none"}.\n` +
                "Return JSON with keys: analysis, visualRules, promptRules, mistakes, confidence. Include colors, fonts, layout, text hierarchy, CTA/logo placement, whitespace, platform suitability, error areas, originality cues, repetition risks, and how to avoid cloning this reference.",
            },
            { type: "image_url", image_url: { url: dataUrl } },
          ] as never,
        },
      ],
      response_format: { type: "json_object" },
    } as never);
    const content = response.choices?.[0]?.message?.content;
    if (!content) return fallbackLearningAnalysis(input);
    const parsed = JSON.parse(content);
    return {
      analysis: parsed.analysis || parsed,
      visualRules: Array.isArray(parsed.visualRules) ? parsed.visualRules : fallbackLearningAnalysis(input).visualRules,
      promptRules: Array.isArray(parsed.promptRules) ? parsed.promptRules : fallbackLearningAnalysis(input).promptRules,
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : fallbackLearningAnalysis(input).mistakes,
      confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.75,
    };
  } catch {
    return fallbackLearningAnalysis(input);
  }
}
