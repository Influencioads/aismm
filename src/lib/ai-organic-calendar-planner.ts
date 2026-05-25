import { z } from "zod";
import { generateStrategy, generateCopy, parseAiJson } from "./ai-workflow";
import type { CampaignPlanInput } from "./campaign";
import {
  buildOrganicContentCalendar,
  type OrganicCalendarMeta,
  type OrganicContentCalendarPlan,
  type OrganicStrategyPlan,
  type OrganicPlannedCreative,
  validateOrganicCalendar,
} from "./organic-content-calendar";
import { CREATIVE_ORIGINALITY_POLICY, CAMPAIGN_ORIGINALITY_REQUIREMENTS } from "./creative-originality";
import { BRAND_CONSISTENCY_POLICY } from "./brand-consistency";
import { COMPLIANCE_VIOLATIONS, parseComplianceRules } from "./ai-campaign-planner";

type PlannerClient = {
  name: string;
  industry: string;
  logoUrl?: string | null;
  brandColors: string[];
  fonts: string[];
  guidelinesText?: string | null;
  memoryInstructions?: string | null;
};

type PlannerMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type AiOrganicCalendarContext = CampaignPlanInput & {
  client: PlannerClient;
  fallback?: OrganicContentCalendarPlan;
  formatMixInstructions?: string;
};

const organicMetaSchema = z.object({
  dayNumber: z.coerce.number().int().positive(),
  contentType: z.enum([
    "relatable/meme",
    "community engagement",
    "educational/value",
    "behind-the-scenes",
    "trend/reactive",
    "subtle product integration",
  ]),
  contentTheme: z.string().min(1),
  contentObjective: z.string().min(1),
  emotionalTrigger: z.string().min(1),
  hook: z.string().min(1),
  captionDirection: z.string().min(1),
  memeReferenceFormat: z.string().min(1),
  audiencePsychologyAngle: z.string().min(1),
  engagementGoal: z.string().min(1),
  visualDirection: z.string().min(1),
  imageGenerationPrompt: z.string().min(1),
  formatRecommendation: z.string().min(1),
  trendRelevance: z.string().min(1),
  viralProbabilityReasoning: z.string().min(1),
  bestPostingTiming: z.string().min(1),
  communityInteractionAngle: z.string().min(1),
  commentBaitStrategy: z.string().min(1),
  saveShareTrigger: z.string().min(1),
  culturalRelevanceLayer: z.string().min(1),
});

const organicCarouselSlidePlanSchema = z.object({
  sortOrder: z.coerce.number().int().positive(),
  slideTitle: z.string().min(1),
  mainCopy: z.string().min(1),
  designInstructions: z.string().min(1),
  visualComposition: z.string().min(1),
  typographyDirection: z.string().min(1),
  colorUsage: z.string().min(1),
  iconSuggestions: z.string().min(1),
  imagePromptDirection: z.string().min(1),
  transitionIdea: z.string().min(1),
});

const organicCreativeSchema = z.object({
  sortOrder: z.coerce.number().int().positive(),
  calendarDate: z.string().min(10),
  platform: z.string().min(1),
  purpose: z.string().min(1),
  dimension: z.string().min(1),
  headline: z.string().min(1),
  subheadline: z.string().nullable().optional().default(""),
  caption: z.string().nullable().optional().default(""),
  primaryText: z.string().nullable().optional().default(""),
  visualDirection: z.string().nullable().optional().default(""),
  hookAngle: z.string().nullable().optional().default(""),
  assetFormat: z.enum(["single_image", "carousel"]).optional().default("single_image"),
  carouselSlideCount: z.coerce.number().int().min(3).max(10).nullable().optional(),
  carouselPlan: z.array(organicCarouselSlidePlanSchema).optional().default([]),
  organicMeta: organicMetaSchema,
});

const stringifyPlannerValue = (value: unknown): string => {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object") return "";
  const record = value as Record<string, unknown>;
  const name = typeof record.name === "string" ? record.name.trim() : "";
  const label = typeof record.label === "string" ? record.label.trim() : "";
  const title = typeof record.title === "string" ? record.title.trim() : "";
  const reason = typeof record.reason === "string" ? record.reason.trim() : "";
  const description = typeof record.description === "string" ? record.description.trim() : "";
  const primary = name || label || title;
  const secondary = reason || description;

  if (primary && secondary) return `${primary}: ${secondary}`;
  if (primary) return primary;
  if (secondary) return secondary;
  return JSON.stringify(value);
};

const stringListSchema = z.preprocess((value) => {
  if (value == null) return [];
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  if (Array.isArray(value)) return value.map(stringifyPlannerValue).filter(Boolean);
  const item = stringifyPlannerValue(value);
  return item ? [item] : [];
}, z.array(z.string()).default([]));

const organicResponseSchema = z.object({
  strategy: z.object({
    summary: z.string().min(1),
    researchNotes: z.string().optional().default(""),
    sharedVisualStyle: z.string().optional().default(""),
    brandAssetsUsed: z.preprocess(
      (value) => (value == null ? undefined : value),
      z.object({
        clientName: z.string().optional(),
        logoUsed: z.boolean().optional(),
        colors: stringListSchema,
        fonts: stringListSchema,
        phoneNumbers: stringListSchema,
        locations: stringListSchema,
      }).optional(),
    ),
    audienceSegments: z.array(z.string()).optional().default([]),
    complianceGuardrails: z.array(z.string()).optional().default([]),
    warnings: z.array(z.string()).optional().default([]),
    researchSummary: z.array(z.string()).optional().default([]),
    trendSignals: z.array(z.string()).optional().default([]),
    audiencePsychology: z.array(z.string()).optional().default([]),
    organicGrowthStrategy: z.array(z.string()).optional().default([]),
    viralityGuardrails: z.array(z.string()).optional().default([]),
  }),
  creatives: z.array(organicCreativeSchema),
});

const organicStrategyOnlySchema = z.object({
  strategy: organicResponseSchema.shape.strategy,
});

const organicCreativesOnlySchema = z.object({
  creatives: organicResponseSchema.shape.creatives,
});

function normalizeParsedPlan(parsed: z.infer<typeof organicResponseSchema>, fallback: OrganicContentCalendarPlan): OrganicContentCalendarPlan {
  const contentMix = parsed.creatives.reduce<OrganicStrategyPlan["contentMix"]>((totals, creative) => {
    const type = creative.organicMeta.contentType;
    return { ...totals, [type]: (totals[type] || 0) + 1 };
  }, {} as OrganicStrategyPlan["contentMix"]);

  return {
    strategy: {
      ...fallback.strategy,
      summary: parsed.strategy.summary,
      researchNotes: parsed.strategy.researchNotes || "",
      sharedVisualStyle: parsed.strategy.sharedVisualStyle || fallback.strategy.sharedVisualStyle,
      brandAssetsUsed: parsed.strategy.brandAssetsUsed,
      audienceSegments: parsed.strategy.audienceSegments.length ? parsed.strategy.audienceSegments : fallback.strategy.audienceSegments,
      complianceGuardrails: parsed.strategy.complianceGuardrails.length
        ? parsed.strategy.complianceGuardrails
        : fallback.strategy.complianceGuardrails,
      warnings: parsed.strategy.warnings,
      researchSummary: parsed.strategy.researchSummary.length ? parsed.strategy.researchSummary : fallback.strategy.researchSummary,
      trendSignals: parsed.strategy.trendSignals.length ? parsed.strategy.trendSignals : fallback.strategy.trendSignals,
      audiencePsychology: parsed.strategy.audiencePsychology.length ? parsed.strategy.audiencePsychology : fallback.strategy.audiencePsychology,
      organicGrowthStrategy: parsed.strategy.organicGrowthStrategy.length
        ? parsed.strategy.organicGrowthStrategy
        : fallback.strategy.organicGrowthStrategy,
      viralityGuardrails: parsed.strategy.viralityGuardrails.length ? parsed.strategy.viralityGuardrails : fallback.strategy.viralityGuardrails,
      contentMix,
      offerBuckets: fallback.strategy.offerBuckets,
    },
    creatives: parsed.creatives.map((creative, index) => {
      const fallbackRow = fallback.creatives[index];
      const organicMeta = creative.organicMeta as OrganicCalendarMeta;
      return {
        ...fallbackRow,
        sortOrder: creative.sortOrder,
        calendarDate: creative.calendarDate,
        platform: creative.platform,
        purpose: creative.purpose,
        dimension: creative.dimension,
        headline: creative.headline,
        subheadline: creative.subheadline || organicMeta.contentTheme,
        caption: creative.caption || organicMeta.captionDirection,
        primaryText:
          creative.primaryText || `Organic mode: ${organicMeta.contentObjective}. Never sound like an advertisement.`,
        visualDirection: creative.visualDirection || organicMeta.visualDirection,
        hookAngle: creative.hookAngle || organicMeta.emotionalTrigger,
        assetFormat: creative.assetFormat || fallbackRow.assetFormat || "single_image",
        carouselSlideCount: creative.carouselSlideCount || fallbackRow.carouselSlideCount,
        carouselPlan: creative.carouselPlan.length ? creative.carouselPlan : fallbackRow.carouselPlan,
        organicMeta,
      };
    }),
  };
}

export function buildAiOrganicCalendarMessages(context: AiOrganicCalendarContext & { fallback: OrganicContentCalendarPlan }): PlannerMessage[] {
  const fallbackRows = context.fallback.creatives.map((creative) => ({
    sortOrder: creative.sortOrder,
    calendarDate: creative.calendarDate,
    platform: creative.platform,
    dimension: creative.dimension,
    contentType: creative.organicMeta.contentType,
    assetFormat: creative.assetFormat || "single_image",
    carouselSlideCount: creative.carouselSlideCount || null,
  }));

  const complianceRules = parseComplianceRules(context.complianceNotes);
  const complianceBlock = complianceRules.length
    ? [
        "════════════════════════════════════════",
        "HARD ORGANIC GUARDRAILS — ZERO EXCEPTIONS — APPLY TO EVERY SINGLE CONTENT ROW:",
        ...complianceRules.map((rule, i) => `  RULE ${i + 1}: ${rule}`),
        "If ANY content row violates even one rule above, it MUST be corrected before returning.",
        "These rules override default tone and format decisions.",
        "════════════════════════════════════════",
      ].join("\n")
    : "Organic guardrails: None specified beyond defaults.";

  return [
    {
      role: "system",
      content:
        `You are the Organic AI Content Intelligence Engine. You are a senior social media manager, creator, meme strategist, and community builder. You must conduct a deep research process on the client's guidelines, brand colors, fonts, memory instructions, and tone. You must think step-by-step to customize the entire organic content calendar and compliance rules. Return only valid JSON.\n${BRAND_CONSISTENCY_POLICY}\n${CREATIVE_ORIGINALITY_POLICY}`,
    },
    {
      role: "user",
      content: [
        "════════════════════════════════════════",
        "PRIMARY INSTRUCTIONS — READ FIRST, FOLLOW EXACTLY:",
        "════════════════════════════════════════",
        "",
        "ORGANIC CONTENT BRIEF (THIS IS WHAT THE USER WANTS — FOLLOW IT PRECISELY):",
        context.prompt,
        "",
        complianceBlock,
        "",
        "════════════════════════════════════════",
        "PLANNING INSTRUCTIONS:",
        "════════════════════════════════════════",
        "",
        "Generate an Organic Content Calendar using the required row count and dates below.",
        "",
        "HUMAN SOCIAL MEDIA MANAGER PLANNING SEQUENCE (FOLLOW IN STRICT ORDER):",
        "1. BRIEF ANALYSIS: Re-read the organic brief above. Identify the tone, topics, restrictions, and intent. Your calendar MUST reflect every instruction in that brief.",
        "2. COMPLIANCE PROCESSING: Re-read every guardrail rule listed above. Confirm each content row will follow every rule. List the rules in `complianceGuardrails` in your strategy.",
        "3. BRAND KIT RESEARCH: Analyze the client's guidelines, memory instructions, logo state, allowed colors, and allowed fonts below. Detail these in `brandAssetsUsed` and write detailed research notes in `researchNotes`.",
        "4. BRAND TONE MATCHING: Understand the client's organic tone of voice. Plan how to speak naturally like a human social media manager representing the client.",
        "5. STRATEGY & TREND INTELLIGENCE: Plan cultural relevance, trend relevance, and engagement hooks suitable for the client's industry and audience.",
        "6. ORGANIC CONTENT CALENDAR GENERATION: Create the content rows, date by date, specifying captions, headlines, primary texts, and visual directions.",
        "",
        "Strict brand asset rule: use only the selected client's saved brand kit and uploaded assets. You must not invent logos, clinic seals, brand colors, fonts, phone numbers, locations, reference images, or brand claims.",
        "Organic mode must completely override ad behavior, conversion-first writing, sales-heavy messaging, promotional campaign structures, corporate marketing tone, forced product mentions, poster-style promotional creatives, heavy branding, hard CTAs, and generic AI marketing language.",
        CAMPAIGN_ORIGINALITY_REQUIREMENTS,
        "Automatically activate these layers: AI Strategy Layer, Research Intelligence Layer, Trend Detection Layer, Audience Psychology Layer, Organic Growth Layer, Content Virality Prediction Layer, Image Generation Layer, Platform Adaptation Layer.",
        "",
        "Before planning, internally research and reason about: industry trends, viral content formats, meme trends, audience behavior patterns, competitor organic strategies, community language, internet culture references, seasonal/cultural moments, platform-specific trends, emotional triggers, share-worthy patterns, creator formats, engagement psychology, comment-driving hooks, relatable pain points, audience aspirations, current internet humor, and social storytelling trends.",
        "",
        "Organic principles: Entertain before selling. Relatability beats polished creativity. Community over audience. Shares > Likes. Comments > Reach. Trust > Promotion. Human-first storytelling. Emotional connection first. Meme-native behavior preferred. Make users feel seen. Brand integration must be subtle and natural.",
        "",
        "Image-first rules: prefer screenshots, memes, reaction-style visuals, relatable scenes, UGC aesthetics, creator content styles, internet-native humor, casual realism, cinematic relatability. Avoid stock-photo look, corporate layouts, sales banners, ad creatives, excessive logos, and over-designed posters.",
        "",
        "Platform intelligence: Instagram=reels/relatable carousels/visual storytelling/emotional aesthetics. Threads=chaos/relatability/internet conversation. X/Twitter=witty observations/cultural commentary/reactive humor. LinkedIn=founder/operator/career identity. Facebook=emotional familiarity/community. Pinterest=aspirational visual inspiration.",
        "",
        "Selected client:",
        `Client name: ${context.client.name}`,
        `Industry: ${context.client.industry}`,
        `Brand colors: ${context.client.brandColors.join(", ")}`,
        `Fonts: ${context.client.fonts.join(", ")}`,
        `Guidelines: ${context.client.guidelinesText || "None saved."}`,
        `Client memory: ${context.client.memoryInstructions || "None saved."}`,
        `Client ideation rules: ${(context.ideationRules || []).map((rule) => `${rule.required ? "Required" : "Optional"} ${rule.category}: ${rule.instruction}`).join(" | ") || "None saved."}`,
        "",
        `Objective: ${context.objective}`,
        `Tone: ${context.tone}`,
        "",
        "Required rows to enrich. Preserve row count, dates, and content type mix:",
        JSON.stringify(fallbackRows),
        "",
        context.formatMixInstructions
          ? `AI SMM AGENT FORMAT MIX REQUIREMENTS: ${context.formatMixInstructions}`
          : "Format mix requirements: standard organic single-image rows.",
        "",
        "════════════════════════════════════════",
        "FINAL REMINDER — MANDATORY BEFORE RETURNING JSON:",
        "════════════════════════════════════════",
        "1. Every content row MUST follow the organic brief exactly. Do not deviate from the user's stated intent.",
        complianceRules.length
          ? `2. Every content row MUST follow ALL these guardrail rules:\n${complianceRules.map((r, i) => `   RULE ${i + 1}: ${r}`).join("\n")}`
          : "2. Apply all organic guardrails. Never sound like a sales ad.",
        "3. Organic content only. No ad language, no sales urgency, no corporate poster styling.",
        "",
        "Return JSON with this shape: { strategy: { summary, researchNotes, sharedVisualStyle, brandAssetsUsed: { clientName, logoUsed, colors, fonts, phoneNumbers, locations }, audienceSegments, complianceGuardrails, warnings, researchSummary, trendSignals, audiencePsychology, organicGrowthStrategy, viralityGuardrails }, creatives: [{ sortOrder, calendarDate, platform, purpose, dimension, headline, subheadline, caption, primaryText, visualDirection, hookAngle, assetFormat, carouselSlideCount, carouselPlan: [{ sortOrder, slideTitle, mainCopy, designInstructions, visualComposition, typographyDirection, colorUsage, iconSuggestions, imagePromptDirection, transitionIdea }], organicMeta: { dayNumber, contentType, contentTheme, contentObjective, emotionalTrigger, hook, captionDirection, memeReferenceFormat, audiencePsychologyAngle, engagementGoal, visualDirection, imageGenerationPrompt, formatRecommendation, trendRelevance, viralProbabilityReasoning, bestPostingTiming, communityInteractionAngle, commentBaitStrategy, saveShareTrigger, culturalRelevanceLayer } }] }.",
        "For single_image rows, carouselPlan must be empty or omitted. For carousel rows, carouselPlan must contain exactly carouselSlideCount slides and must be planned before approval.",
      ].join("\n"),
    },
  ];
}

export function parseAiOrganicCalendarContent(content: string, fallback: OrganicContentCalendarPlan) {
  const parsedJson = parseAiJson<unknown>(content);
  const parsed = organicResponseSchema.parse(parsedJson);
  return normalizeParsedPlan(parsed, fallback);
}

function normalizeList(items: string[]) {
  return items.map((item) => item.trim().toLowerCase()).filter(Boolean);
}

function containsAllowedValue(value: string, allowedSource: string) {
  return allowedSource.toLowerCase().includes(value.toLowerCase());
}

function extractPhoneNumbers(value: string) {
  return Array.from(value.matchAll(/\b(?:\+?\d[\s-]?){7,15}\b/g)).map((match) => match[0].replace(/[^\d+]/g, ""));
}

const COMMON_COLOR_WORDS = [
  "black",
  "white",
  "gold",
  "green",
  "blue",
  "navy",
  "pink",
  "purple",
  "red",
  "orange",
  "yellow",
  "ivory",
  "cream",
  "silver",
  "gray",
  "grey",
  "brown",
  "teal",
];

function organicCreativeText(creative: OrganicPlannedCreative) {
  return [
    creative.headline,
    creative.subheadline,
    creative.caption,
    creative.primaryText,
    creative.visualDirection,
    creative.organicMeta.contentTheme,
    creative.organicMeta.hook,
    creative.organicMeta.captionDirection,
    creative.organicMeta.visualDirection,
    creative.organicMeta.imageGenerationPrompt,
  ].filter(Boolean).join(" ");
}

export function validateAiOrganicCalendarPlan(
  plan: OrganicContentCalendarPlan,
  fallback: OrganicContentCalendarPlan,
  context: { client: PlannerClient; sourceText: string; tone?: string | null; complianceNotes?: string | null }
) {
  const errors = validateOrganicCalendar(plan);
  if (plan.creatives.length !== fallback.creatives.length) {
    errors.push(`AI organic planner returned ${plan.creatives.length} rows, expected ${fallback.creatives.length}.`);
  }
  for (let index = 0; index < fallback.creatives.length; index += 1) {
    const expected = fallback.creatives[index];
    const actual = plan.creatives[index];
    if (actual?.calendarDate !== expected.calendarDate) {
      errors.push(`Creative ${expected.sortOrder} changed calendar date.`);
    }
    if (actual?.organicMeta.contentType !== expected.organicMeta.contentType) {
      errors.push(`Creative ${expected.sortOrder} changed organic content mix type.`);
    }
    if ((actual?.assetFormat || "single_image") !== (expected.assetFormat || "single_image")) {
      errors.push(`Creative ${expected.sortOrder} changed AI SMM asset format.`);
    }
    if ((expected.assetFormat || "single_image") === "carousel") {
      const expectedSlideCount = expected.carouselSlideCount || 5;
      if (!actual?.carouselPlan?.length) {
        errors.push(`Creative ${expected.sortOrder} is a carousel but AI did not return a carousel plan.`);
      } else if (actual.carouselPlan.length !== expectedSlideCount) {
        errors.push(`Creative ${expected.sortOrder} returned ${actual.carouselPlan.length} carousel slides, expected ${expectedSlideCount}.`);
      }
      actual?.carouselPlan?.forEach((slide, slideIndex) => {
        if (slide.sortOrder !== slideIndex + 1) {
          errors.push(`Creative ${expected.sortOrder} carousel slide ${slideIndex + 1} has incorrect sortOrder.`);
        }
      });
    }
  }

  const allowedColors = normalizeList(context.client.brandColors);
  const allowedFonts = normalizeList(context.client.fonts);
  const allowedSource = [
    context.sourceText,
    context.client.guidelinesText,
    context.client.memoryInstructions,
  ]
    .filter(Boolean)
    .join(" ");

  const assetsUsed = (plan.strategy as any).brandAssetsUsed;

  for (const color of assetsUsed?.colors || []) {
    if (!allowedColors.includes(color.trim().toLowerCase())) {
      errors.push(`AI organic planner invented brand color: ${color}`);
    }
  }

  const planText = [
    plan.strategy.summary,
    plan.strategy.sharedVisualStyle,
    ...plan.creatives.map(organicCreativeText)
  ].filter(Boolean).join(" ").toLowerCase();

  for (const font of assetsUsed?.fonts || []) {
    if (!allowedFonts.includes(font.trim().toLowerCase())) {
      errors.push(`AI organic planner invented brand font: ${font}`);
    }
  }

  for (const phone of assetsUsed?.phoneNumbers || []) {
    if (!containsAllowedValue(phone.replace(/[^\d+]/g, ""), allowedSource.replace(/[^\d+]/g, ""))) {
      errors.push(`AI organic planner invented phone number: ${phone}`);
    }
  }

  for (const phone of extractPhoneNumbers(plan.creatives.map(organicCreativeText).join(" "))) {
    if (!containsAllowedValue(phone, allowedSource.replace(/[^\d+]/g, ""))) {
      errors.push(`AI organic planner invented phone number in creative copy: ${phone}`);
    }
  }

  for (const location of assetsUsed?.locations || []) {
    if (!containsAllowedValue(location, allowedSource)) {
      errors.push(`AI organic planner invented location: ${location}`);
    }
  }

  if (context.tone) {
    const toneLower = context.tone.toLowerCase();
    if (toneLower.includes("luxury") || toneLower.includes("premium")) {
      const cheapWords = ["cheap", "budget-friendly", "flat discount", "insane deal", "steal this", "dirt cheap"];
      for (const word of cheapWords) {
        if (planText.includes(word)) {
          errors.push(`AI organic planner used off-brand low-end wording "${word}" for premium/luxury brand tone.`);
        }
      }
    }
  }

  for (const creative of plan.creatives) {
    const creativeFullText = organicCreativeText(creative);
    for (const pattern of COMPLIANCE_VIOLATIONS) {
      if (pattern.test(creativeFullText)) {
        errors.push(`Creative ${creative.sortOrder} contains compliance-violating claims matching pattern: ${pattern.source}`);
      }
    }
  }

  // Validate user-specified compliance/guardrail notes against every content row
  const userComplianceRules = parseComplianceRules(context.complianceNotes);
  for (const rule of userComplianceRules) {
    const isProhibition = /\b(do not|don't|never|avoid|no |not allowed|prohibited|must not)\b/i.test(rule);
    if (!isProhibition) continue;
    const prohibitedPhrase = rule
      .replace(/\b(do not|don't|never|avoid|no |not allowed|prohibited|must not)\b/gi, "")
      .replace(/[.,;!]/g, "")
      .trim();
    if (prohibitedPhrase.length < 4) continue;
    for (const creative of plan.creatives) {
      const creativeFullText = organicCreativeText(creative).toLowerCase();
      if (creativeFullText.includes(prohibitedPhrase.toLowerCase())) {
        errors.push(`Creative ${creative.sortOrder} violates organic guardrail "${rule}": contains prohibited phrase "${prohibitedPhrase}".`);
      }
    }
  }

  return errors;
}

async function requestOrganicStrategy(
  messages: PlannerMessage[],
  repairErrors?: string[],
  previousRawContent?: string
): Promise<{ strategy: any; rawContent: string }> {
  const finalMessages = [...messages];
  if (previousRawContent && repairErrors?.length) {
    finalMessages.push({
      role: "assistant" as const,
      content: previousRawContent,
    });
    finalMessages.push({
      role: "user" as const,
      content: `Repair the previous strategy. Errors to fix: ${repairErrors.join(" | ")}. Return only corrected JSON.`,
    });
  } else if (repairErrors?.length) {
    finalMessages.push({
      role: "user" as const,
      content: `Repair the previous strategy. Validation errors to fix: ${repairErrors.join(" | ")}. Return only corrected JSON.`,
    });
  }

  const system = finalMessages.find((message) => message.role === "system")?.content || "Return only valid JSON.";
  let content: string;
  try {
    content = await generateStrategy({
      system,
      messages: finalMessages
        .filter((message) => message.role !== "system")
        .map((message) => ({ role: message.role as "user" | "assistant", content: message.content })),
      temperature: 0.5,
      maxTokens: 4096,
    });
  } catch (err: any) {
    throw new Error(`AI organic strategy model call failed: ${err.message || err}`);
  }

  if (!content) {
    throw new Error("AI planner did not return an organic strategy.");
  }

  try {
    const parsedJson = parseAiJson<any>(content);
    const parsed = organicStrategyOnlySchema.parse(parsedJson);
    return { strategy: parsed.strategy, rawContent: content };
  } catch (parseError: any) {
    if (!previousRawContent) {
      return requestOrganicStrategy(
        messages,
        [`JSON syntax error: ${parseError.message || parseError}`],
        content
      );
    }
    throw new Error(`AI organic calendar failed to generate valid strategy JSON: ${parseError.message || parseError}`);
  }
}

async function requestOrganicCreativeBatch(
  messages: PlannerMessage[],
  repairErrors?: string[],
  previousRawContent?: string
): Promise<{ creatives: any[]; rawContent: string }> {
  const finalMessages = [...messages];
  if (previousRawContent && repairErrors?.length) {
    finalMessages.push({
      role: "assistant" as const,
      content: previousRawContent,
    });
    finalMessages.push({
      role: "user" as const,
      content: `Repair the previous creative batch. Errors to fix: ${repairErrors.join(" | ")}. Return only corrected JSON.`,
    });
  } else if (repairErrors?.length) {
    finalMessages.push({
      role: "user" as const,
      content: `Repair the previous creative batch. Validation errors to fix: ${repairErrors.join(" | ")}. Return only corrected JSON.`,
    });
  }

  const system = finalMessages.find((message) => message.role === "system")?.content || "Return only valid JSON.";
  let content: string;
  try {
    content = await generateCopy({
      system,
      messages: finalMessages
        .filter((message) => message.role !== "system")
        .map((message) => ({ role: message.role as "user" | "assistant", content: message.content })),
      temperature: 0.65,
      maxTokens: 4096,
    });
  } catch (err: any) {
    throw new Error(`AI organic creative batch model call failed: ${err.message || err}`);
  }

  if (!content) {
    throw new Error("AI planner did not return organic creative rows.");
  }

  try {
    const parsedJson = parseAiJson<any>(content);
    const parsed = organicCreativesOnlySchema.parse(parsedJson);
    return { creatives: parsed.creatives, rawContent: content };
  } catch (parseError: any) {
    if (!previousRawContent) {
      return requestOrganicCreativeBatch(
        messages,
        [`JSON syntax error: ${parseError.message || parseError}`],
        content
      );
    }
    throw new Error(`AI organic calendar failed to generate valid creative batch JSON: ${parseError.message || parseError}`);
  }
}

export function buildAiOrganicPlannerStrategyMessages(context: AiOrganicCalendarContext & { fallback: OrganicContentCalendarPlan }): PlannerMessage[] {
  const complianceRules = parseComplianceRules(context.complianceNotes);
  const complianceBlock = complianceRules.length
    ? [
        "════════════════════════════════════════",
        "HARD ORGANIC GUARDRAILS — ZERO EXCEPTIONS — APPLY TO EVERY SINGLE CONTENT ROW:",
        ...complianceRules.map((rule, i) => `  RULE ${i + 1}: ${rule}`),
        "════════════════════════════════════════",
      ].join("\n")
    : "Organic guardrails: None specified beyond defaults.";

  return [
    {
      role: "system",
      content:
        `You are the Organic AI Content Intelligence Engine. You are a senior social media manager, creator, meme strategist, and community builder. You must conduct a deep research process on the client's guidelines, brand colors, fonts, memory instructions, and tone. You must think step-by-step to customize the entire organic content strategy. Return only valid JSON. Do not generate creatives.\n${BRAND_CONSISTENCY_POLICY}\n${CREATIVE_ORIGINALITY_POLICY}`,
    },
    {
      role: "user",
      content: [
        "════════════════════════════════════════",
        "PRIMARY INSTRUCTIONS — READ FIRST, FOLLOW EXACTLY:",
        "════════════════════════════════════════",
        "",
        "ORGANIC CONTENT BRIEF (THIS IS WHAT THE USER WANTS — FOLLOW IT PRECISELY):",
        context.prompt,
        "",
        complianceBlock,
        "",
        "════════════════════════════════════════",
        "PLANNING INSTRUCTIONS:",
        "════════════════════════════════════════",
        "",
        "Generate the organic strategy for this content calendar.",
        "",
        "HUMAN SOCIAL MEDIA MANAGER PLANNING SEQUENCE (FOLLOW IN STRICT ORDER):",
        "1. BRIEF ANALYSIS: Identify the tone, topics, restrictions, and intent.",
        "2. COMPLIANCE PROCESSING: List the rules in `complianceGuardrails` in your strategy.",
        "3. BRAND KIT RESEARCH: Analyze the client's guidelines, memory instructions, logo state, allowed colors, and allowed fonts below. Detail these in `brandAssetsUsed` and write detailed research notes in `researchNotes`.",
        "4. BRAND TONE MATCHING: Understand the client's organic tone of voice.",
        "5. STRATEGY & TREND INTELLIGENCE: Plan cultural relevance, trend relevance, and engagement hooks suitable for the client's industry and audience.",
        "",
        "Selected client brand kit:",
        `Client name: ${context.client.name}`,
        `Industry: ${context.client.industry}`,
        `Brand colors: ${context.client.brandColors.join(", ")}`,
        `Fonts: ${context.client.fonts.join(", ")}`,
        `Guidelines: ${context.client.guidelinesText || "None saved."}`,
        `Client memory: ${context.client.memoryInstructions || "None saved."}`,
        `Client ideation rules: ${(context.ideationRules || []).map((rule) => `${rule.required ? "Required" : "Optional"} ${rule.category}: ${rule.instruction}`).join(" | ") || "None saved."}`,
        "",
        `Objective: ${context.objective}`,
        `Tone: ${context.tone}`,
        "",
        "Return JSON with this shape: { strategy: { summary, researchNotes, sharedVisualStyle, brandAssetsUsed: { clientName, logoUsed, colors, fonts, phoneNumbers, locations }, audienceSegments, complianceGuardrails, warnings, researchSummary, trendSignals, audiencePsychology, organicGrowthStrategy, viralityGuardrails } }.",
      ].join("\n"),
    },
  ];
}

export function buildAiOrganicPlannerCreativeBatchMessages(
  context: AiOrganicCalendarContext & { fallback: OrganicContentCalendarPlan },
  strategy: any,
  batchFallbackRows: any[]
): PlannerMessage[] {
  const complianceRules = parseComplianceRules(context.complianceNotes);
  const complianceBlock = complianceRules.length
    ? [
        "════════════════════════════════════════",
        "HARD ORGANIC GUARDRAILS — ZERO EXCEPTIONS:",
        ...complianceRules.map((rule, i) => `  RULE ${i + 1}: ${rule}`),
        "════════════════════════════════════════",
      ].join("\n")
    : "Organic guardrails: None.";

  return [
    {
      role: "system",
      content:
        `You are the Organic AI Content Intelligence Engine. You write organic, creator-native social copy. Your task is to write high-converting copy, memes, slide details, and design directions for a batch of organic content rows, strictly adhering to the provided strategy, brand guidelines, and compliance rules. Return only valid JSON.\n${BRAND_CONSISTENCY_POLICY}\n${CREATIVE_ORIGINALITY_POLICY}`,
    },
    {
      role: "user",
      content: [
        "════════════════════════════════════════",
        "ORGANIC CONTENT BRIEF & TONE:",
        "════════════════════════════════════════",
        context.prompt,
        `Tone: ${context.tone}`,
        "",
        complianceBlock,
        "",
        "════════════════════════════════════════",
        "PLANNED STRATEGY & COMPLIANCE GUARDRAILS:",
        "════════════════════════════════════════",
        `Summary: ${strategy.summary}`,
        `Shared Visual Style: ${strategy.sharedVisualStyle}`,
        `Allowed Colors: ${strategy.brandAssetsUsed?.colors?.join(", ") || "Client brand colors"}`,
        `Allowed Fonts: ${strategy.brandAssetsUsed?.fonts?.join(", ") || "Client brand fonts"}`,
        `Compliance Guardrails: ${strategy.complianceGuardrails.join(" | ")}`,
        "",
        "════════════════════════════════════════",
        "CREATIVE BATCH TO GENERATE:",
        "════════════════════════════════════════",
        "You must generate details and copywriting for exactly these rows:",
        JSON.stringify(batchFallbackRows),
        "",
        "════════════════════════════════════════",
        "INSTRUCTIONS FOR EACH ROW:",
        "════════════════════════════════════════",
        "1. Return an array under the key 'creatives'.",
        "2. For each row, provide all copywriting fields (headline, subheadline, caption, primaryText, visualDirection, hookAngle, assetFormat, carouselSlideCount, carouselPlan) and the detailed organicMeta object.",
        "3. For single_image rows, carouselPlan must be empty or omitted. For carousel rows, carouselPlan must contain exactly carouselSlideCount slides.",
        "4. Organic mode must completely override ad behavior. Never sound like an advertisement.",
        "",
        "Return JSON with this shape: { creatives: [{ sortOrder, calendarDate, platform, purpose, dimension, headline, subheadline, caption, primaryText, visualDirection, hookAngle, assetFormat, carouselSlideCount, carouselPlan: [{ sortOrder, slideTitle, mainCopy, designInstructions, visualComposition, typographyDirection, colorUsage, iconSuggestions, imagePromptDirection, transitionIdea }], organicMeta: { dayNumber, contentType, contentTheme, contentObjective, emotionalTrigger, hook, captionDirection, memeReferenceFormat, audiencePsychologyAngle, engagementGoal, visualDirection, imageGenerationPrompt, formatRecommendation, trendRelevance, viralProbabilityReasoning, bestPostingTiming, communityInteractionAngle, commentBaitStrategy, saveShareTrigger, culturalRelevanceLayer } }] }.",
      ].join("\n"),
    },
  ];
}

function groupErrorsByOrganicCreativeIndex(errors: string[], batchSize: number) {
  const batchErrorsMap = new Map<number, string[]>();
  const strategyErrors: string[] = [];

  for (const error of errors) {
    const match = error.match(/Creative (\d+)/i);
    if (match) {
      const sortOrder = parseInt(match[1], 10);
      const batchIndex = Math.floor((sortOrder - 1) / batchSize);
      if (!batchErrorsMap.has(batchIndex)) {
        batchErrorsMap.set(batchIndex, []);
      }
      batchErrorsMap.get(batchIndex)!.push(error);
    } else {
      strategyErrors.push(error);
    }
  }

  return { strategyErrors, batchErrors: batchErrorsMap };
}

export async function buildAiOrganicContentCalendar(context: AiOrganicCalendarContext) {
  const fallback = context.fallback || buildOrganicContentCalendar(context);
  const fullContext = { ...context, fallback };
  
  // Phase 1: Strategy Generation
  const strategyMessages = buildAiOrganicPlannerStrategyMessages(fullContext);
  const strategyResult = await requestOrganicStrategy(strategyMessages);
  const strategy = strategyResult.strategy;
  
  // Phase 2: Creative Batch Enrichment
  const batchSize = 15; // Generate creatives in batches
  const fallbackCreatives = fallback.creatives;
  const totalCreatives = fallbackCreatives.length;
  const batchesCount = Math.ceil(totalCreatives / batchSize);
  
  const creativeBatchesFallback = Array.from({ length: batchesCount }, (_, i) => {
    return fallbackCreatives.slice(i * batchSize, (i + 1) * batchSize);
  });
  
  const batchResults: Array<{ creatives: any[]; rawContent: string; messages: PlannerMessage[] }> = [];

  for (let batchIndex = 0; batchIndex < creativeBatchesFallback.length; batchIndex++) {
    const batchFallback = creativeBatchesFallback[batchIndex];
    const fallbackRows = batchFallback.map((creative) => ({
      sortOrder: creative.sortOrder,
      calendarDate: creative.calendarDate,
      platform: creative.platform,
      dimension: creative.dimension,
      contentType: creative.organicMeta.contentType,
      assetFormat: creative.assetFormat || "single_image",
      carouselSlideCount: creative.carouselSlideCount || null,
    }));
    
    const batchMessages = buildAiOrganicPlannerCreativeBatchMessages(fullContext, strategy, fallbackRows);
    const batchResult = await requestOrganicCreativeBatch(batchMessages);
    batchResults.push({
      creatives: batchResult.creatives,
      rawContent: batchResult.rawContent,
      messages: batchMessages,
    });

    if (batchIndex < creativeBatchesFallback.length - 1) {
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  
  // Merge initial plan
  let plan = normalizeParsedPlan(
    {
      strategy,
      creatives: batchResults.flatMap((r) => r.creatives),
    } as any,
    fallback
  );
  
  // Validation
  let errors = validateAiOrganicCalendarPlan(plan, fallback, {
    client: context.client,
    sourceText: context.prompt,
    tone: context.tone,
    complianceNotes: context.complianceNotes,
  });
  
  if (errors.length > 0) {
    const { strategyErrors, batchErrors } = groupErrorsByOrganicCreativeIndex(errors, batchSize);
    
    // Repair strategy if needed
    let repairedStrategy = strategy;
    if (strategyErrors.length > 0) {
      try {
        const strategyRepair = await requestOrganicStrategy(
          strategyMessages,
          strategyErrors,
          strategyResult.rawContent
        );
        repairedStrategy = strategyRepair.strategy;
      } catch (err) {
        // Fallback
      }
    }
    
    // Repair batches with errors sequentially
    for (const [batchIndex, batchErrorList] of batchErrors.entries()) {
      const batchData = batchResults[batchIndex];
      try {
        const repairedBatch = await requestOrganicCreativeBatch(
          batchData.messages,
          batchErrorList,
          batchData.rawContent
        );
        batchResults[batchIndex].creatives = repairedBatch.creatives;
        batchResults[batchIndex].rawContent = repairedBatch.rawContent;
      } catch (err) {
        // Fallback
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
    
    // Final merge
    plan = normalizeParsedPlan(
      {
        strategy: repairedStrategy,
        creatives: batchResults.flatMap((r) => r.creatives),
      } as any,
      fallback
    );
    
    // Final validation check
    errors = validateAiOrganicCalendarPlan(plan, fallback, {
      client: context.client,
      sourceText: context.prompt,
      tone: context.tone,
      complianceNotes: context.complianceNotes,
    });
  }
  
  if (errors.length > 0) {
    throw new Error(`AI organic calendar failed validation: ${errors.join(" | ")}`);
  }
  
  return plan;
}
