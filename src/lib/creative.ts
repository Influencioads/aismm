import { CREATIVE_ORIGINALITY_POLICY, ORIGINALITY_NEGATIVE_PROMPTS } from "./creative-originality";
import { BRAND_CONSISTENCY_POLICY, BRAND_CONSISTENCY_NEGATIVE_PROMPTS } from "./brand-consistency";

export type PromptClient = {
  name: string;
  industry: string;
  brandColors: string[];
  fonts: string[];
  brandGuidelines?: string | null;
  memoryInstructions?: string | null;
  logoUrl?: string | null;
};

export type CreativePromptInput = {
  client: PromptClient;
  purpose: string;
  dimension: string;
  tone: string;
  headline: string;
  subheadline?: string | null;
  cta?: string | null;
  offer?: string | null;
  extraInstructions?: string | null;
  campaignObjective?: string | null;
  targetAudience?: string | null;
  funnelStage?: string | null;
  platformPlacement?: string | null;
  primaryPainPoint?: string | null;
  proofTrustElement?: string | null;
  offerUrgency?: string | null;
  complianceNotes?: string | null;
  visualStyle?: string | null;
  compositionStyle?: string | null;
  copyDensity?: string | null;
  logoPlacement?: string | null;
  ctaPlacement?: string | null;
  outputFormat?: string | null;
  selectedReferenceCount?: number | null;
  ideationRules?: Array<{ category: string; instruction: string; required: boolean; appliesTo: string }>;
  learningInsights?: Array<{ source: string; visualRules: string[]; promptRules: string[]; mistakes: string[] }>;
  platformRules?: string[];
};

export type CreativeBriefPlan = {
  audienceAngle: string;
  hook: string;
  copyHierarchy: string;
  visualHierarchy: string;
  layoutPlan: string;
  colorFontUsage: string;
  logoUsage: string;
  ctaTreatment: string;
  memorySummary: string;
  referenceDirection: string;
  ideationSummary: string;
  learningSummary: string;
  negativePrompts: string;
};

const DIMENSION_LABELS: Record<string, string> = {
  "1:1": "square 1:1 social feed creative",
  "4:5": "portrait 4:5 Instagram/Meta feed creative",
  "9:16": "vertical 9:16 story creative",
  "16:9": "landscape 16:9 ad creative",
};

const COST_BY_DIMENSION: Record<string, number> = {
  "1:1": 0.04,
  "4:5": 0.05,
  "16:9": 0.06,
  "9:16": 0.08,
};

const PURPOSE_GUIDANCE: Record<string, string> = {
  "Meta Ad": "high-CTR hook, thumb-stop visual, strong first-read benefit, offer clarity, mobile feed scannability",
  "Instagram Post": "polished feed design, brand recall, refined visual balance, save/share appeal, premium social finish",
  "Facebook Post": "clear offer framing, accessible copy hierarchy, social proof cues, broad-feed readability",
  "Story Creative": "top/bottom safe zones, fast CTA, vertical hierarchy, tap-through clarity, minimal clutter",
  "Real Estate Ad": "aspirational lifestyle, location/value cues, premium space, architectural credibility, calm luxury",
  "Healthcare Ad": "trust, clarity, conservative claims, reassuring visuals, compliant benefit language, calm tone",
  "Festival Post": "occasion mood, cultural warmth, brand-safe celebration, festive color accents, tasteful typography",
  "Offer Creative": "discount/benefit hierarchy, urgency, CTA dominance, price/value clarity, conversion-focused layout",
};

function valueOrDefault(value: string | null | undefined, fallback: string) {
  return value?.trim() || fallback;
}

export function buildCreativeBrief(input: CreativePromptInput): CreativeBriefPlan {
  const objective = valueOrDefault(input.campaignObjective, `Promote ${input.client.name} with a clear ${input.purpose} objective`);
  const audience = valueOrDefault(input.targetAudience, `${input.client.industry} prospects`);
  const painPoint = valueOrDefault(input.primaryPainPoint, "They need a clear reason to stop scrolling and trust the brand");
  const proof = valueOrDefault(input.proofTrustElement, "Use brand credibility and visual polish as trust signals");
  const urgency = valueOrDefault(input.offerUrgency, input.offer || "Keep urgency subtle and credible");
  const composition = valueOrDefault(input.compositionStyle, "Hero visual with clear headline, supporting copy, and CTA zones");
  const logoPlacement = valueOrDefault(input.logoPlacement, "Top-left corner");
  const ctaPlacement = valueOrDefault(input.ctaPlacement, "Lower-right high-attention area");
  const headline = valueOrDefault(input.headline, "Primary campaign hook");
  const cta = valueOrDefault(input.cta, "Clear CTA");
  const memory = valueOrDefault(input.client.memoryInstructions, "No persistent client memory saved yet.");
  const referenceCount = input.selectedReferenceCount ?? 0;
  const ideationRules = input.ideationRules || [];
  const requiredIdeation = ideationRules.filter((rule) => rule.required);
  const learningInsights = input.learningInsights || [];

  return {
    audienceAngle: `${audience}: speak to ${painPoint} while moving them toward ${objective}.`,
    hook: `${headline} should act as the thumb-stop hook and connect immediately to the audience desire.`,
    copyHierarchy: `1) Headline: ${headline}. 2) Supporting proof/offer: ${proof}${input.offer ? ` and ${input.offer}` : ""}. 3) CTA: ${cta}.`,
    visualHierarchy: `${composition}. Make the first focal point obvious, then guide the eye to the copy and CTA.`,
    layoutPlan: `Design for ${input.dimension} on ${valueOrDefault(input.platformPlacement, "social placement")} at the ${valueOrDefault(input.funnelStage, "awareness/consideration")} stage.`,
    colorFontUsage: `Use only the approved brand colors (${input.client.brandColors.join(", ") || "client brand colors"}) and typography strictly limited to ${input.client.fonts.join(", ") || "the client brand fonts"}. Accent colors must only be derived from this palette.`,
    logoUsage: `Use the uploaded client logo as a visual reference and place it at ${logoPlacement}; keep it crisp, unobstructed, and proportionate.`,
    ctaTreatment: `Place CTA at ${ctaPlacement}; make it prominent without overwhelming the brand image. Urgency cue: ${urgency}.`,
    memorySummary: `Persistent client memory: ${memory}`,
    referenceDirection:
      referenceCount > 0
        ? `Use the ${referenceCount} temporary per-generation design inspiration reference image${referenceCount === 1 ? "" : "s"} for mood, composition, lighting, styling, layout, and art direction only; do not save them as persistent client memory.`
        : "No temporary per-creative design inspiration references uploaded.",
    ideationSummary: ideationRules.length
      ? `Client ideation rules applied: ${ideationRules.map((rule) => `${rule.required ? "Required" : "Optional"} ${rule.category}: ${rule.instruction}`).join(" | ")}`
      : "No client ideation rules saved yet.",
    learningSummary: learningInsights.length
      ? `Creative learning applied from ${learningInsights.map((insight) => insight.source).join(", ")}.`
      : "No learned creative insights matched this request.",
    negativePrompts: `Avoid distorted text, misspelled words, fake logos, low-resolution artifacts, busy backgrounds behind copy, misleading claims, extra random copy, off-brand colors, and off-brand styling. ${ORIGINALITY_NEGATIVE_PROMPTS}, ${BRAND_CONSISTENCY_NEGATIVE_PROMPTS}`,
  };
}

export function buildCreativePrompt(input: CreativePromptInput) {
  const brief = buildCreativeBrief(input);
  const content = [
    `Headline: ${input.headline}`,
    input.subheadline ? `Subheadline: ${input.subheadline}` : null,
    input.offer ? `Offer: ${input.offer}` : null,
    input.cta ? `CTA: ${input.cta}` : null,
  ].filter(Boolean);
  const purposeGuidance = PURPOSE_GUIDANCE[input.purpose] ?? "clear social-first composition, strong brand recall, readable copy, and conversion-aware layout";

  return [
    "Role",
    "Act as a senior social media manager, performance ads strategist, and senior graphic designer preparing a production-ready internal agency creative.",
    "",
    "Client Brand Kit",
    `Client: ${input.client.name}. Industry: ${input.client.industry}.`,
    `Brand colors: ${input.client.brandColors.join(", ") || "Use the uploaded brand colors"}.`,
    `Font style: ${input.client.fonts.join(", ") || "Use brand-appropriate typography"}.`,
    `Guidelines: ${input.client.brandGuidelines || "Keep the design premium, clear, brand-safe, and easy to approve."}`,
    "",
    "Brand Consistency & Identity Protection Engine",
    BRAND_CONSISTENCY_POLICY,
    "",
    "Persistent Client Memory",
    input.client.memoryInstructions
      ? `Always follow these saved client instructions: ${input.client.memoryInstructions}`
      : "No saved client memory instructions.",
    "",
    "Client Ideation Rules",
    input.ideationRules?.length
      ? input.ideationRules
          .map((rule) => `${rule.required ? "HARD REQUIREMENT" : "Preference"} (${rule.category}, ${rule.appliesTo}): ${rule.instruction}`)
          .join("\n")
      : "No client ideation rules saved.",
    "",
    "Campaign Strategy",
    `Purpose: ${input.purpose}. Dimension: ${input.dimension} (${DIMENSION_LABELS[input.dimension] ?? "social creative"}). Tone: ${input.tone}.`,
    `Objective: ${valueOrDefault(input.campaignObjective, "Drive qualified attention and action")}. Funnel stage: ${valueOrDefault(input.funnelStage, "Awareness/Consideration")}.`,
    `Platform placement: ${valueOrDefault(input.platformPlacement, "Social feed")}. Output format: ${valueOrDefault(input.outputFormat, "PNG")}.`,
    `Purpose-specific guidance: ${purposeGuidance}.`,
    "",
    "Audience Psychology",
    `Target audience: ${valueOrDefault(input.targetAudience, "Relevant client prospects")}.`,
    `Primary pain point/desire: ${valueOrDefault(input.primaryPainPoint, "Need a clear, credible reason to act")}.`,
    `Proof/trust element: ${valueOrDefault(input.proofTrustElement, "Use visual polish and brand credibility")}.`,
    `Offer urgency: ${valueOrDefault(input.offerUrgency, input.offer || "Keep urgency tasteful and believable")}.`,
    "",
    "Ad Copy Hierarchy",
    `Required copy: ${content.join(" | ")}.`,
    brief.copyHierarchy,
    `Copy density: ${valueOrDefault(input.copyDensity, "Balanced")}. Render clean, readable, correctly spelled text.`,
    "",
    "Graphic Design Direction",
    `Visual style: ${valueOrDefault(input.visualStyle, "Premium brand-led social creative")}.`,
    `Composition style: ${valueOrDefault(input.compositionStyle, "Hero visual with structured text zones")}.`,
    brief.visualHierarchy,
    brief.layoutPlan,
    input.selectedReferenceCount && input.selectedReferenceCount > 0
      ? `Per-Creative Design Inspiration\nUse the ${input.selectedReferenceCount} temporary per-generation design inspiration reference image${input.selectedReferenceCount === 1 ? "" : "s"} for composition, lighting, styling, mood, and layout direction only. Do not copy exact third-party assets, logos, protected characters, or layouts, and do not treat these temporary references as persistent client memory.`
      : null,
    "",
    "Platform Rules",
    "Use mobile-first safe margins, strong first-glance readability, and a layout that works in fast-scrolling ad placements.",
    input.platformRules?.length ? input.platformRules.map((rule) => `Platform rule: ${rule}`).join("\n") : null,
    "",
    CREATIVE_ORIGINALITY_POLICY,
    "",
    "Learned Creative Standards",
    input.learningInsights?.length
      ? input.learningInsights
          .map((insight) =>
            [
              `Source: ${insight.source}`,
              insight.visualRules.length ? `Visual rules: ${insight.visualRules.join("; ")}` : null,
              insight.promptRules.length ? `Prompt rules: ${insight.promptRules.join("; ")}` : null,
              insight.mistakes.length ? `Avoid from analysis: ${insight.mistakes.join("; ")}` : null,
            ]
              .filter(Boolean)
              .join("\n"),
          )
          .join("\n")
      : "No learned creative standards matched this request.",
    "Use learned insights as industry guidance only; never copy exact third-party layouts, logos, people, or protected assets.",
    "",
    "Logo & Brand Usage",
    brief.logoUsage,
    `Logo placement instruction: ${valueOrDefault(input.logoPlacement, "Top-left corner")}.`,
    `CTA placement instruction: ${valueOrDefault(input.ctaPlacement, "Lower-right high-attention area")}.`,
    "",
    "Readability Rules",
    "Render clean, readable, correctly spelled text with no distorted words, no extra random copy, and no busy overlays behind text. Maintain clear safe margins and readable gaps around all copy. Do not let text cross faces, products, logos, or high-detail areas. Keep phone/location visible when client ideation rules require them.",
    "",
    "Quality Control",
    `Compliance notes: ${valueOrDefault(input.complianceNotes, "Avoid misleading claims and keep claims supportable.")}.`,
    brief.negativePrompts,
    input.extraInstructions ? `User-provided extra instructions (Note: These must NOT override brand consistency, brand colors, brand fonts, or compliance guardrails): ${input.extraInstructions}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

export function estimateImageCost(dimension: string) {
  return COST_BY_DIMENSION[dimension] ?? 0.05;
}

export function openAiSizeForDimension(dimension: string) {
  if (dimension === "9:16" || dimension === "4:5") return "1024x1536";
  if (dimension === "16:9") return "1536x1024";
  return "1024x1024";
}

export function labelToEnum(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
}
