import { z } from "zod";
import { generateStrategy, generateCopy, parseAiJson } from "./ai-workflow";
import type { CampaignPlanInput, CampaignStrategyPlan, PlannedCampaignCreative } from "./campaign";
import { buildCampaignPlan } from "./campaign";
import { CAMPAIGN_ORIGINALITY_REQUIREMENTS, CREATIVE_ORIGINALITY_POLICY } from "./creative-originality";
import { BRAND_CONSISTENCY_POLICY } from "./brand-consistency";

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

export type AiCampaignPlannerContext = CampaignPlanInput & {
  client: PlannerClient;
  fallback: { strategy: CampaignStrategyPlan; creatives: PlannedCampaignCreative[] };
};

export type AiCampaignPlan = {
  strategy: CampaignStrategyPlan & {
    brandAssetsUsed?: {
      clientName?: string;
      logoUsed?: boolean;
      colors?: string[];
      fonts?: string[];
      phoneNumbers?: string[];
      locations?: string[];
    };
  };
  creatives: PlannedCampaignCreative[];
};

const plannerCreativeSchema = z.object({
  sortOrder: z.number().int().positive(),
  calendarDate: z.string().optional(),
  offerBucket: z.string().optional(),
  treatmentName: z.string().nullable().optional(),
  priceText: z.string().nullable().optional(),
  originalPriceText: z.string().nullable().optional(),
  discountText: z.string().nullable().optional(),
  visualDirection: z.string().nullable().optional(),
  platform: z.string().optional(),
  purpose: z.string().optional(),
  dimension: z.string().optional(),
  funnelStage: z.string().min(1),
  hookAngle: z.string().min(1),
  headline: z.string().min(1),
  subheadline: z.string().nullable().optional().default(""),
  cta: z.string().nullable().optional().default(""),
  offer: z.string().nullable().optional().default(""),
  caption: z.string().nullable().optional().default(""),
  primaryText: z.string().nullable().optional().default(""),
});

function stringifyPlannerValue(value: unknown) {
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
}

const stringListSchema = z.preprocess((value) => {
  if (value == null) return [];
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  if (Array.isArray(value)) return value.map(stringifyPlannerValue).filter(Boolean);
  const item = stringifyPlannerValue(value);
  return item ? [item] : [];
}, z.array(z.string()).default([]));

const plannerStringSchema = z.preprocess((value) => stringifyPlannerValue(value), z.string());

const plannerOfferBucketSchema = z.preprocess((value) => {
  if (typeof value === "string") {
    return { name: value, count: 1, offer: value, raw: "AI planned offer" };
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    const name = stringifyPlannerValue(record.name || record.treatmentName || record.title || record.label);
    const offer = stringifyPlannerValue(record.offer || record.raw || record.description || name);
    return {
      ...record,
      name,
      offer,
    };
  }
  return value;
}, z.object({
  name: z.string().min(1),
  count: z.coerce.number().int().positive().default(1),
  offer: z.string().min(1),
  raw: z.string().optional().default("AI planned offer"),
  treatmentName: z.string().nullable().optional(),
  priceText: z.string().nullable().optional(),
  originalPriceText: z.string().nullable().optional(),
  discountText: z.string().nullable().optional(),
}));

const plannerResponseSchema = z.object({
  strategy: z.object({
    summary: plannerStringSchema.pipe(z.string().min(1)),
    researchNotes: plannerStringSchema.optional().default(""),
    offerBuckets: z.array(plannerOfferBucketSchema).catch([]),
    sharedVisualStyle: plannerStringSchema.optional().default(""),
    oneOfferRule: plannerStringSchema.optional().default("One creative = one offer only."),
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
    audienceSegments: stringListSchema,
    funnelMix: stringListSchema,
    ctaStrategy: plannerStringSchema.optional().default("Use clear booking CTAs and readable pricing."),
    complianceGuardrails: stringListSchema,
    ideationApplied: stringListSchema,
    warnings: stringListSchema,
  }),
  creatives: z.array(plannerCreativeSchema),
});

const strategyOnlySchema = z.object({
  strategy: plannerResponseSchema.shape.strategy,
});

const creativesOnlySchema = z.object({
  creatives: plannerResponseSchema.shape.creatives,
});

function normalizeList(items: string[]) {
  return items.map((item) => item.trim().toLowerCase()).filter(Boolean);
}

function extractPhoneNumbers(value: string) {
  return Array.from(value.matchAll(/\b(?:\+?\d[\s-]?){7,15}\b/g)).map((match) => match[0].replace(/[^\d+]/g, ""));
}

function containsAllowedValue(value: string, allowedSource: string) {
  return allowedSource.toLowerCase().includes(value.toLowerCase());
}

function creativeText(creative: PlannedCampaignCreative) {
  return [
    creative.offerBucket,
    creative.treatmentName,
    creative.priceText,
    creative.originalPriceText,
    creative.discountText,
    creative.headline,
    creative.subheadline,
    creative.cta,
    creative.offer,
    creative.caption,
    creative.primaryText,
    creative.visualDirection,
  ]
    .filter(Boolean)
    .join(" ");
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

function normalizeParsedPlan(
  parsed: z.infer<typeof plannerResponseSchema>,
  fallback: { strategy: CampaignStrategyPlan; creatives: PlannedCampaignCreative[] }
): AiCampaignPlan {
  const hasFallback = fallback.creatives && fallback.creatives.length > 0;
  const creativesSource = hasFallback ? fallback.creatives : parsed.creatives;

  return {
    strategy: {
      summary: parsed.strategy.summary,
      researchNotes: parsed.strategy.researchNotes || "",
      offerBuckets: parsed.strategy.offerBuckets.length ? parsed.strategy.offerBuckets : fallback.strategy.offerBuckets,
      sharedVisualStyle: parsed.strategy.sharedVisualStyle,
      oneOfferRule: parsed.strategy.oneOfferRule,
      audienceSegments: parsed.strategy.audienceSegments,
      funnelMix: parsed.strategy.funnelMix,
      ctaStrategy: parsed.strategy.ctaStrategy,
      complianceGuardrails: parsed.strategy.complianceGuardrails,
      ideationApplied: parsed.strategy.ideationApplied,
      warnings: parsed.strategy.warnings,
      brandAssetsUsed: parsed.strategy.brandAssetsUsed,
    },
    creatives: creativesSource.map((sourceItem) => {
      const fallbackCreative = hasFallback ? sourceItem : {};
      const generated = hasFallback
        ? (parsed.creatives.find((c) => c.sortOrder === sourceItem.sortOrder) || {})
        : sourceItem;

      return {
        ...fallbackCreative,
        treatmentName: (generated as any).treatmentName || (fallbackCreative as any).treatmentName || (fallbackCreative as any).offerBucket || "",
        priceText: (generated as any).priceText || (fallbackCreative as any).priceText || null,
        originalPriceText: (generated as any).originalPriceText || (fallbackCreative as any).originalPriceText || null,
        discountText: (generated as any).discountText || (fallbackCreative as any).discountText || null,
        visualDirection: (generated as any).visualDirection || parsed.strategy.sharedVisualStyle || (fallbackCreative as any).visualDirection || null,
        subheadline: (generated as any).subheadline || "",
        cta: (generated as any).cta || "",
        offer: (generated as any).offer || (fallbackCreative as any).offer || (fallbackCreative as any).offerBucket || "",
        caption: (generated as any).caption || "",
        primaryText: (generated as any).primaryText || "",
        purpose: (generated as any).purpose || (fallbackCreative as any).purpose || "Offer Creative",
        funnelStage: (generated as any).funnelStage || (fallbackCreative as any).funnelStage || "Awareness",
        hookAngle: (generated as any).hookAngle || (fallbackCreative as any).hookAngle || "Direct Offer",
        headline: (generated as any).headline || (fallbackCreative as any).headline || "",
        sortOrder: sourceItem.sortOrder,
        calendarDate: (generated as any).calendarDate || (fallbackCreative as any).calendarDate || "",
        offerBucket: (generated as any).offerBucket || (fallbackCreative as any).offerBucket || "",
        platform: (generated as any).platform || (fallbackCreative as any).platform || "",
        dimension: (generated as any).dimension || (fallbackCreative as any).dimension || "",
      };
    }),
  };
}

export function getMissingCampaignBrandAssets(client: PlannerClient) {
  return [
    client.logoUrl ? null : "Client logo is missing.",
    client.brandColors.length ? null : "Client brand colors are missing.",
    client.fonts.length ? null : "Client brand fonts are missing.",
  ].filter((item): item is string => Boolean(item));
}

export const COMPLIANCE_VIOLATIONS = [
  /\bguaranteed\b/i,
  /\bcure\b/i,
  /\blose\s+\d+\s*(?:kg|kgs|pounds|lbs)\b/i,
  /\b100%\s*(?:results|safe)\b/i,
  /\bpermanent cure\b/i,
  /\brisk[-\s]?free\b/i,
  /\bno side effects\b/i,
  /\bscientific proof to cure\b/i,
  /\bperfect skin\b/i,
];

/** Parse complianceNotes into individual rules for explicit injection and validation */
function parseComplianceRules(notes: string | null | undefined): string[] {
  if (!notes?.trim()) return [];
  return notes
    .split(/[.\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 4);
}

export function buildAiPlannerMessages(context: AiCampaignPlannerContext): PlannerMessage[] {
  const offerSummary = context.fallback.strategy.offerBuckets
    .map((bucket) => `${bucket.name}: ${bucket.count} creative(s), ${bucket.offer}`)
    .join("\n");
  const fallbackRows = context.fallback.creatives.map((creative) => ({
    sortOrder: creative.sortOrder,
    calendarDate: creative.calendarDate,
    offerBucket: creative.offerBucket,
    treatmentName: creative.treatmentName,
    priceText: creative.priceText,
    originalPriceText: creative.originalPriceText,
    discountText: creative.discountText,
    platform: creative.platform,
    dimension: creative.dimension,
  }));

  const complianceRules = parseComplianceRules(context.complianceNotes);
  const complianceBlock = complianceRules.length
    ? [
        "════════════════════════════════════════",
        "HARD COMPLIANCE RULES — ZERO EXCEPTIONS — APPLY TO EVERY SINGLE CREATIVE ROW:",
        ...complianceRules.map((rule, i) => `  RULE ${i + 1}: ${rule}`),
        "If ANY creative violates even one rule above, it MUST be corrected before returning.",
        "These rules override default style and format decisions.",
        "════════════════════════════════════════",
      ].join("\n")
    : "Compliance notes: None specified.";

  return [
    {
      role: "system",
      content:
        "You are a senior social media manager, performance ads strategist, and compliance officer. You must conduct a deep research process on the client's guidelines, logos, fonts, brand tone, and compliance rules. You must think step-by-step to customize the entire calendar and guardrails based on this specific brand kit. Return only valid JSON. Do not generate images.",
    },
    {
      role: "user",
      content: [
        "════════════════════════════════════════",
        "PRIMARY INSTRUCTIONS — READ FIRST, FOLLOW EXACTLY:",
        "════════════════════════════════════════",
        "",
        "CAMPAIGN BRIEF (THIS IS WHAT THE USER WANTS — FOLLOW IT PRECISELY):",
        context.prompt,
        "",
        complianceBlock,
        "",
        "════════════════════════════════════════",
        "PLANNING INSTRUCTIONS:",
        "════════════════════════════════════════",
        "",
        "Create a deeply analysed monthly campaign plan before image generation.",
        "",
        "HUMAN SOCIAL MEDIA MANAGER PLANNING SEQUENCE (FOLLOW IN STRICT ORDER):",
        "1. CAMPAIGN BRIEF ANALYSIS: Re-read the campaign brief above. Identify every offer, price, discount, and instruction explicitly stated. Your plan MUST reflect every specific detail from that brief — do not invent, omit, or substitute offers.",
        "2. COMPLIANCE PROCESSING: Re-read every compliance rule listed above. Confirm each creative row will follow every rule. List the rules in `complianceGuardrails` in your strategy.",
        "3. BRAND KIT RESEARCH: Analyze the client's guidelines, memory instructions, logo state, allowed colors, and allowed fonts below. Detail these in `brandAssetsUsed` and write detailed research notes in `researchNotes`.",
        "4. BRAND TONE LOCK: Match tone constraints based on the tone parameter and client Guidelines. Plan copywriting hooks that strictly follow this personality.",
        "5. AUDIENCE PSYCHOLOGY: Plan hook angles matching target funnel stages.",
        "6. CONTENT CALENDAR: Allocate one offer per creative and generate rows. Each row MUST exactly match an offer from the campaign brief. Do not add made-up offers.",
        "",
        "Hard rule: one creative = one offer only. Never combine separate treatments, services, prices, or discounts in one row unless the user explicitly says combo offer.",
        "Strict brand asset rule: use only the selected client's saved brand kit and uploaded assets. You must not invent logos, clinic seals, brand colors, fonts, phone numbers, locations, reference images, or brand claims.",
        "",
        BRAND_CONSISTENCY_POLICY,
        "",
        CREATIVE_ORIGINALITY_POLICY,
        CAMPAIGN_ORIGINALITY_REQUIREMENTS,
        "",
        "Selected client brand kit:",
        `Client name: ${context.client.name}`,
        `Industry: ${context.client.industry}`,
        `Uploaded logo URL exists: ${Boolean(context.client.logoUrl)}`,
        `Allowed brand colors only: ${context.client.brandColors.join(", ")}`,
        `Allowed fonts only: ${context.client.fonts.join(", ")}`,
        `Brand guidelines: ${context.client.guidelinesText || "None saved."}`,
        `Client memory: ${context.client.memoryInstructions || "None saved."}`,
        `Client ideation rules: ${(context.ideationRules || []).map((rule) => `${rule.required ? "Required" : "Optional"} ${rule.category}: ${rule.instruction}`).join(" | ") || "None saved."}`,
        "",
        `Objective: ${context.objective}`,
        `Tone: ${context.tone}`,
        `Date range: ${context.startDate}${context.endDate ? ` to ${context.endDate}` : ""}`,
        `Selected platforms: ${context.platforms.join(", ")}`,
        `Selected dimensions: ${context.dimensions.join(", ")}`,
        "",
        "Deterministic offer allocation that must be respected unless it violates the prompt:",
        offerSummary,
        "",
        "Required rows and dates to enrich:",
        JSON.stringify(fallbackRows),
        "",
        "════════════════════════════════════════",
        "FINAL REMINDER — MANDATORY BEFORE RETURNING JSON:",
        "════════════════════════════════════════",
        "1. Every offer in your output MUST come directly from the campaign brief. No invented offers.",
        complianceRules.length
          ? `2. Every creative row MUST follow ALL these compliance rules:\n${complianceRules.map((r, i) => `   RULE ${i + 1}: ${r}`).join("\n")}`
          : "2. Apply all compliance guardrails.",
        "3. One creative = one offer. Never mix two separate offers in one row.",
        "",
        "Return JSON with this shape: { strategy: { summary, researchNotes, offerBuckets, sharedVisualStyle, oneOfferRule, brandAssetsUsed: { clientName, logoUsed, colors, fonts, phoneNumbers, locations }, audienceSegments, funnelMix, ctaStrategy, complianceGuardrails, ideationApplied, warnings }, creatives: [{ sortOrder, funnelStage, hookAngle, headline, subheadline, cta, offer, caption, primaryText, visualDirection }] }.",
        "Note: For each creative row, you only need to return the sortOrder and the newly generated copywriting/creative fields. You can omit calendarDate, platform, dimension, offerBucket, prices, and treatmentName as they will be automatically merged on the server.",
        "Every creative row must focus on one offer and must not mention any other offer.",
      ].join("\n"),
    },
  ];
}

export function validateAiCampaignPlan(
  plan: AiCampaignPlan,
  context: { client: PlannerClient; sourceText: string; tone?: string | null; fallback: { strategy: CampaignStrategyPlan; creatives: PlannedCampaignCreative[] }; complianceNotes?: string | null },
) {
  const errors: string[] = [];
  const allowedColors = normalizeList(context.client.brandColors);
  const allowedFonts = normalizeList(context.client.fonts);
  const allowedSource = [
    context.sourceText,
    context.client.guidelinesText,
    context.client.memoryInstructions,
    context.fallback.strategy.ideationApplied.join(" "),
  ]
    .filter(Boolean)
    .join(" ");
  const assetsUsed = plan.strategy.brandAssetsUsed;

  for (const color of assetsUsed?.colors || []) {
    if (!allowedColors.includes(color.trim().toLowerCase())) {
      errors.push(`AI planner invented brand color: ${color}`);
    }
  }
  const planText = [plan.strategy.sharedVisualStyle, plan.creatives.map(creativeText).join(" ")].filter(Boolean).join(" ").toLowerCase();
  for (const font of assetsUsed?.fonts || []) {
    if (!allowedFonts.includes(font.trim().toLowerCase())) {
      errors.push(`AI planner invented brand font: ${font}`);
    }
  }
  for (const phone of assetsUsed?.phoneNumbers || []) {
    if (!containsAllowedValue(phone.replace(/[^\d+]/g, ""), allowedSource.replace(/[^\d+]/g, ""))) {
      errors.push(`AI planner invented phone number: ${phone}`);
    }
  }
  for (const phone of extractPhoneNumbers(plan.creatives.map(creativeText).join(" "))) {
    if (!containsAllowedValue(phone, allowedSource.replace(/[^\d+]/g, ""))) {
      errors.push(`AI planner invented phone number in creative copy: ${phone}`);
    }
  }
  for (const location of assetsUsed?.locations || []) {
    if (!containsAllowedValue(location, allowedSource)) {
      errors.push(`AI planner invented location: ${location}`);
    }
  }

  if (context.tone) {
    const toneLower = context.tone.toLowerCase();
    const planTextLower = [
      plan.strategy.summary,
      plan.strategy.sharedVisualStyle,
      ...plan.creatives.map(c => `${c.headline} ${c.subheadline} ${c.caption} ${c.primaryText}`)
    ].filter(Boolean).join(" ").toLowerCase();

    if (toneLower.includes("luxury") || toneLower.includes("premium")) {
      const cheapWords = ["cheap", "budget-friendly", "flat discount", "insane deal", "steal this", "dirt cheap"];
      for (const word of cheapWords) {
        if (planTextLower.includes(word)) {
          errors.push(`AI planner used off-brand low-end wording "${word}" for premium/luxury brand tone.`);
        }
      }
    }
  }

  for (const creative of plan.creatives) {
    const creativeFullText = creativeText(creative);
    for (const pattern of COMPLIANCE_VIOLATIONS) {
      if (pattern.test(creativeFullText)) {
        errors.push(`Creative ${creative.sortOrder} contains compliance-violating claims matching pattern: ${pattern.source}`);
      }
    }
  }

  // Validate user-specified compliance notes against every creative
  const userComplianceRules = parseComplianceRules(context.complianceNotes);
  for (const rule of userComplianceRules) {
    const ruleKeywords = rule.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    if (ruleKeywords.length === 0) continue;
    // Check if rule is a prohibition (contains "do not", "never", "avoid", "no ")
    const isProhibition = /\b(do not|don't|never|avoid|no |not allowed|prohibited|must not)\b/i.test(rule);
    if (!isProhibition) continue;
    // Extract key phrases to check against creative copy
    const prohibitedPhrase = rule
      .replace(/\b(do not|don't|never|avoid|no |not allowed|prohibited|must not)\b/gi, "")
      .replace(/[.,;!]/g, "")
      .trim();
    if (prohibitedPhrase.length < 4) continue;
    for (const creative of plan.creatives) {
      const creativeFullText = creativeText(creative).toLowerCase();
      if (creativeFullText.includes(prohibitedPhrase.toLowerCase())) {
        errors.push(`Creative ${creative.sortOrder} violates compliance rule "${rule}": contains prohibited phrase "${prohibitedPhrase}".`);
      }
    }
  }

  if (plan.creatives.length !== context.fallback.creatives.length) {
    errors.push(`AI planner returned ${plan.creatives.length} rows, expected ${context.fallback.creatives.length}.`);
  }

  const expectedOfferCounts = new Map(context.fallback.strategy.offerBuckets.map((bucket) => [bucket.name, bucket.count]));
  const actualOfferCounts = new Map<string, number>();
  for (const creative of plan.creatives) {
    actualOfferCounts.set(creative.offerBucket, (actualOfferCounts.get(creative.offerBucket) || 0) + 1);
  }
  for (const [offerName, expectedCount] of expectedOfferCounts) {
    if ((actualOfferCounts.get(offerName) || 0) !== expectedCount) {
      errors.push(`AI planner changed allocation for ${offerName}.`);
    }
  }

  const offerNames = context.fallback.strategy.offerBuckets.map((bucket) => bucket.name);
  for (const creative of plan.creatives) {
    const text = creativeText(creative).toLowerCase();
    for (const otherOffer of offerNames) {
      if (otherOffer !== creative.offerBucket && text.includes(otherOffer.toLowerCase())) {
        errors.push(`Creative ${creative.sortOrder} mentions another offer: ${otherOffer}`);
      }
    }
  }

  return errors;
}

export function parseAiPlannerContent(
  content: string,
  fallback?: { strategy: CampaignStrategyPlan; creatives: PlannedCampaignCreative[] }
) {
  const parsedJson = parseAiJson<unknown>(content);
  const parsed = plannerResponseSchema.parse(parsedJson);
  const resolvedFallback = fallback || { strategy: { offerBuckets: [] } as any, creatives: [] };
  return normalizeParsedPlan(parsed, resolvedFallback);
}

async function requestStrategy(
  messages: PlannerMessage[],
  repairErrors?: string[],
  previousRawContent?: string
): Promise<{ strategy: CampaignStrategyPlan; rawContent: string }> {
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
      temperature: 0.3,
      maxTokens: 4096,
    });
  } catch (err: any) {
    throw new Error(`AI strategy model call failed: ${err.message || err}`);
  }

  if (!content) {
    throw new Error("AI planner did not return a strategy.");
  }

  try {
    const parsedJson = parseAiJson<any>(content);
    const parsed = strategyOnlySchema.parse(parsedJson);
    return { strategy: parsed.strategy as CampaignStrategyPlan, rawContent: content };
  } catch (parseError: any) {
    if (!previousRawContent) {
      return requestStrategy(
        messages,
        [`JSON syntax error: ${parseError.message || parseError}`],
        content
      );
    }
    throw new Error(`AI campaign planner failed to generate valid strategy JSON: ${parseError.message || parseError}`);
  }
}

async function requestCreativeBatch(
  messages: PlannerMessage[],
  repairErrors?: string[],
  previousRawContent?: string
): Promise<{ creatives: PlannedCampaignCreative[]; rawContent: string }> {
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
      temperature: 0.35,
      maxTokens: 4096,
    });
  } catch (err: any) {
    throw new Error(`AI creative batch model call failed: ${err.message || err}`);
  }

  if (!content) {
    throw new Error("AI planner did not return creative rows.");
  }

  try {
    const parsedJson = parseAiJson<any>(content);
    const parsed = creativesOnlySchema.parse(parsedJson);
    return { creatives: parsed.creatives as PlannedCampaignCreative[], rawContent: content };
  } catch (parseError: any) {
    if (!previousRawContent) {
      return requestCreativeBatch(
        messages,
        [`JSON syntax error: ${parseError.message || parseError}`],
        content
      );
    }
    throw new Error(`AI campaign planner failed to generate valid creative batch JSON: ${parseError.message || parseError}`);
  }
}

export function buildAiPlannerStrategyMessages(context: AiCampaignPlannerContext): PlannerMessage[] {
  const offerSummary = context.fallback.strategy.offerBuckets
    .map((bucket) => `${bucket.name}: ${bucket.count} creative(s), ${bucket.offer}`)
    .join("\n");

  const complianceRules = parseComplianceRules(context.complianceNotes);
  const complianceBlock = complianceRules.length
    ? [
        "════════════════════════════════════════",
        "HARD COMPLIANCE RULES — ZERO EXCEPTIONS — APPLY TO EVERY SINGLE CREATIVE ROW:",
        ...complianceRules.map((rule, i) => `  RULE ${i + 1}: ${rule}`),
        "════════════════════════════════════════",
      ].join("\n")
    : "Compliance notes: None specified.";

  return [
    {
      role: "system",
      content:
        "You are a senior social media manager, performance ads strategist, and compliance officer. You must conduct a deep research process on the client's guidelines, logos, fonts, brand tone, and compliance rules. You must think step-by-step to customize the entire campaign strategy. Return only valid JSON. Do not generate images or creative rows.",
    },
    {
      role: "user",
      content: [
        "════════════════════════════════════════",
        "PRIMARY INSTRUCTIONS — READ FIRST, FOLLOW EXACTLY:",
        "════════════════════════════════════════",
        "",
        "CAMPAIGN BRIEF (THIS IS WHAT THE USER WANTS — FOLLOW IT PRECISELY):",
        context.prompt,
        "",
        complianceBlock,
        "",
        "════════════════════════════════════════",
        "PLANNING INSTRUCTIONS:",
        "════════════════════════════════════════",
        "",
        "Create a deeply analysed campaign strategy.",
        "",
        "HUMAN SOCIAL MEDIA MANAGER PLANNING SEQUENCE (FOLLOW IN STRICT ORDER):",
        "1. CAMPAIGN BRIEF ANALYSIS: Identify every offer, price, discount, and instruction explicitly stated.",
        "2. COMPLIANCE PROCESSING: List the rules in `complianceGuardrails` in your strategy.",
        "3. BRAND KIT RESEARCH: Analyze the client's guidelines, memory instructions, logo state, allowed colors, and allowed fonts below. Detail these in `brandAssetsUsed` and write detailed research notes in `researchNotes`.",
        "4. BRAND TONE LOCK: Match tone constraints based on the tone parameter and client Guidelines.",
        "",
        "Selected client brand kit:",
        `Client name: ${context.client.name}`,
        `Industry: ${context.client.industry}`,
        `Uploaded logo URL exists: ${Boolean(context.client.logoUrl)}`,
        `Allowed brand colors only: ${context.client.brandColors.join(", ")}`,
        `Allowed fonts only: ${context.client.fonts.join(", ")}`,
        `Brand guidelines: ${context.client.guidelinesText || "None saved."}`,
        `Client memory: ${context.client.memoryInstructions || "None saved."}`,
        `Client ideation rules: ${(context.ideationRules || []).map((rule) => `${rule.required ? "Required" : "Optional"} ${rule.category}: ${rule.instruction}`).join(" | ") || "None saved."}`,
        "",
        `Objective: ${context.objective}`,
        `Tone: ${context.tone}`,
        `Date range: ${context.startDate}${context.endDate ? ` to ${context.endDate}` : ""}`,
        `Selected platforms: ${context.platforms.join(", ")}`,
        `Selected dimensions: ${context.dimensions.join(", ")}`,
        "",
        "Deterministic offer allocation that must be respected unless it violates the prompt:",
        offerSummary,
        "",
        "Return JSON with this shape: { strategy: { summary, researchNotes, offerBuckets, sharedVisualStyle, oneOfferRule, brandAssetsUsed: { clientName, logoUsed, colors, fonts, phoneNumbers, locations }, audienceSegments, funnelMix, ctaStrategy, complianceGuardrails, ideationApplied, warnings } }.",
      ].join("\n"),
    },
  ];
}

export function buildAiPlannerCreativeBatchMessages(
  context: AiCampaignPlannerContext,
  strategy: CampaignStrategyPlan,
  batchFallbackRows: any[]
): PlannerMessage[] {
  const complianceRules = parseComplianceRules(context.complianceNotes);
  const complianceBlock = complianceRules.length
    ? [
        "════════════════════════════════════════",
        "HARD COMPLIANCE RULES — ZERO EXCEPTIONS:",
        ...complianceRules.map((rule, i) => `  RULE ${i + 1}: ${rule}`),
        "════════════════════════════════════════",
      ].join("\n")
    : "Compliance notes: None.";

  return [
    {
      role: "system",
      content:
        "You are a senior social media manager, performance ads copywriter, and performance analyst. Your task is to write high-converting copy and design directions for a batch of creatives, strictly adhering to the provided strategy, brand guidelines, and compliance rules. Return only valid JSON.",
    },
    {
      role: "user",
      content: [
        "════════════════════════════════════════",
        "CAMPAIGN BRIEF & TONE:",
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
        `One Offer Rule: ${strategy.oneOfferRule}`,
        `Allowed Colors: ${strategy.brandAssetsUsed?.colors?.join(", ") || "Client brand colors"}`,
        `Allowed Fonts: ${strategy.brandAssetsUsed?.fonts?.join(", ") || "Client brand fonts"}`,
        `Compliance Guardrails: ${strategy.complianceGuardrails.join(" | ")}`,
        `CTA Strategy: ${strategy.ctaStrategy}`,
        "",
        "════════════════════════════════════════",
        "CREATIVE BATCH TO COPYWRITE:",
        "════════════════════════════════════════",
        "You must generate copywriting and creative direction for exactly these rows:",
        JSON.stringify(batchFallbackRows),
        "",
        "════════════════════════════════════════",
        "INSTRUCTIONS FOR EACH ROW:",
        "════════════════════════════════════════",
        "1. Return an array under the key 'creatives'.",
        "2. For each row, write high CTR copy (headline, subheadline, cta, offer, caption, primaryText) and visual direction matching its funnel stage and hook angle.",
        "3. Match brand tone perfectly.",
        "4. One creative = one offer only.",
        "5. Return only the sortOrder and the newly generated copywriting/creative fields. You can omit other metadata fields.",
        "",
        "Return JSON with this shape: { creatives: [{ sortOrder, funnelStage, hookAngle, headline, subheadline, cta, offer, caption, primaryText, visualDirection }] }.",
      ].join("\n"),
    },
  ];
}

function groupErrorsByCreativeIndex(errors: string[], batchSize: number) {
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

export async function buildAiCampaignPlan(context: Omit<AiCampaignPlannerContext, "fallback">) {
  const fallback = buildCampaignPlan(context);
  const fullContext = { ...context, fallback };
  
  // Phase 1: Strategy Generation
  const strategyMessages = buildAiPlannerStrategyMessages(fullContext);
  const strategyResult = await requestStrategy(strategyMessages);
  const strategy = strategyResult.strategy;
  
  // Phase 2: Creative Batch Enrichment
  const batchSize = 15; // Generate creatives in batches
  const fallbackCreatives = fallback.creatives;
  const totalCreatives = fallbackCreatives.length;
  const batchesCount = Math.ceil(totalCreatives / batchSize);
  
  const creativeBatchesFallback = Array.from({ length: batchesCount }, (_, i) => {
    return fallbackCreatives.slice(i * batchSize, (i + 1) * batchSize);
  });
  
  const batchResults: Array<{ creatives: PlannedCampaignCreative[]; rawContent: string; messages: PlannerMessage[] }> = [];

  for (let batchIndex = 0; batchIndex < creativeBatchesFallback.length; batchIndex++) {
    const batchFallback = creativeBatchesFallback[batchIndex];
    const fallbackRows = batchFallback.map((creative) => ({
      sortOrder: creative.sortOrder,
      calendarDate: creative.calendarDate,
      offerBucket: creative.offerBucket,
      treatmentName: creative.treatmentName,
      priceText: creative.priceText,
      originalPriceText: creative.originalPriceText,
      discountText: creative.discountText,
      platform: creative.platform,
      dimension: creative.dimension,
    }));
    
    const batchMessages = buildAiPlannerCreativeBatchMessages(fullContext, strategy, fallbackRows);
    const batchResult = await requestCreativeBatch(batchMessages);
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
  let errors = validateAiCampaignPlan(plan, {
    client: context.client,
    sourceText: context.prompt,
    tone: context.tone,
    fallback,
    complianceNotes: context.complianceNotes,
  });
  
  if (errors.length > 0) {
    const { strategyErrors, batchErrors } = groupErrorsByCreativeIndex(errors, batchSize);
    
    // Repair strategy if needed (unlikely, but handled)
    let repairedStrategy = strategy;
    if (strategyErrors.length > 0) {
      try {
        const strategyRepair = await requestStrategy(
          strategyMessages,
          strategyErrors,
          strategyResult.rawContent
        );
        repairedStrategy = strategyRepair.strategy;
      } catch (err) {
        // Fallback to original strategy if repair fails
      }
    }
    
    // Repair batches with errors sequentially
    for (const [batchIndex, batchErrorList] of batchErrors.entries()) {
      const batchData = batchResults[batchIndex];
      try {
        const repairedBatch = await requestCreativeBatch(
          batchData.messages,
          batchErrorList,
          batchData.rawContent
        );
        batchResults[batchIndex].creatives = repairedBatch.creatives;
        batchResults[batchIndex].rawContent = repairedBatch.rawContent;
      } catch (err) {
        // Fallback to original batch if repair fails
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
    errors = validateAiCampaignPlan(plan, {
      client: context.client,
      sourceText: context.prompt,
      tone: context.tone,
      fallback,
      complianceNotes: context.complianceNotes,
    });
  }
  
  if (errors.length > 0) {
    throw new Error(`AI campaign plan failed validation: ${errors.join(" | ")}`);
  }
  
  return plan;
}

export { parseComplianceRules };
