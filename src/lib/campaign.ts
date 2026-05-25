import { labelToEnum } from "./creative";

export type CampaignPlanInput = {
  clientName: string;
  clientIndustry: string;
  prompt: string;
  totalCreatives: number;
  startDate: string;
  endDate?: string | null;
  objective: string;
  platforms: string[];
  dimensions: string[];
  tone: string;
  complianceNotes?: string | null;
  ideationRules?: Array<{ category: string; instruction: string; required: boolean; appliesTo: string }>;
};

export type OfferBucket = {
  name: string;
  count: number;
  offer: string;
  raw: string;
  treatmentName?: string | null;
  priceText?: string | null;
  originalPriceText?: string | null;
  discountText?: string | null;
};

export type PlannedCampaignCreative = {
  sortOrder: number;
  calendarDate: string;
  offerBucket: string;
  treatmentName?: string | null;
  priceText?: string | null;
  originalPriceText?: string | null;
  discountText?: string | null;
  visualDirection?: string | null;
  platform: string;
  purpose: string;
  dimension: string;
  funnelStage: string;
  hookAngle: string;
  headline: string;
  subheadline: string;
  cta: string;
  offer: string;
  caption: string;
  primaryText: string;
};

export type CampaignStrategyPlan = {
  summary: string;
  offerBuckets: OfferBucket[];
  sharedVisualStyle?: string;
  oneOfferRule?: string;
  audienceSegments: string[];
  funnelMix: string[];
  ctaStrategy: string;
  complianceGuardrails: string[];
  ideationApplied: string[];
  warnings: string[];
  researchNotes?: string;
  brandAssetsUsed?: {
    clientName?: string;
    logoUsed?: boolean;
    colors?: string[];
    fonts?: string[];
    phoneNumbers?: string[];
    locations?: string[];
  };
};

const DEFAULT_PLATFORMS = ["Meta", "Instagram", "Facebook", "Story"];
const DEFAULT_DIMENSIONS = ["1:1", "4:5", "9:16"];
const ANGLES = [
  "Problem-solution",
  "Price/offer-led",
  "Result/desire-led",
  "Trust/proof-led",
  "Urgency/scarcity",
  "Educational/explainer",
];
const FILLER_BUCKETS = [
  "Brand Trust",
  "Client Testimonial",
  "Consultation Reminder",
  "FAQ Explainer",
  "Retargeting Reminder",
  "Limited Offer Reminder",
  "Treatment Benefits",
  "Expert Care",
  "Social Proof",
  "Monthly Booking Push",
];
const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
};

function addDays(date: string, days: number) {
  const base = date ? new Date(`${date}T00:00:00.000Z`) : new Date();
  base.setUTCDate(base.getUTCDate() + days);
  return base;
}

function formatDateInput(date: Date) {
  return date.toISOString().slice(0, 10);
}

function cleanSpaces(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function titleCase(value: string) {
  return cleanSpaces(value)
    .split(" ")
    .map((word) => (word ? `${word[0].toUpperCase()}${word.slice(1).toLowerCase()}` : word))
    .join(" ");
}

function normalizeRupee(value: string) {
  return value.replace(/â‚¹/g, "₹");
}

function parseCount(value?: string) {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (/^\d{1,2}$/.test(normalized)) return Number(normalized);
  return NUMBER_WORDS[normalized] || null;
}

function normalizeCurrencyText(value: string) {
  return value.replace(/\?(?=\s*[\d,]+)/g, "₹");
}

function detectPerOfferCount(prompt: string) {
  const normalized = cleanSpaces(prompt);
  const unit = "(?:creatives?|ads?|designs?|variations?|versions?)";
  const count = "(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty)";
  const eachOffer = normalized.match(new RegExp(`\\beach\\s+offer\\s+${count}\\s+(?:different\\s+)?${unit}\\b`, "i"));
  if (eachOffer) return parseCount(eachOffer[1]);
  const perOffer = normalized.match(new RegExp(`\\b(?:make|create|generate)?\\s*${count}\\s+(?:different\\s+)?${unit}\\s+(?:per|for each)\\s+offer\\b`, "i"));
  if (perOffer) return parseCount(perOffer[1]);
  const offerVariants = normalized.match(new RegExp(`\\b(?:per|for each)\\s+offer\\s+(?:make|create|generate)?\\s*${count}\\s+(?:different\\s+)?${unit}\\b`, "i"));
  return parseCount(offerVariants?.[1]);
}

function detectGlobalDiscount(prompt: string) {
  return normalizeRupee(prompt).match(/\b\d{1,2}%\s*OFF\b/i)?.[0].toUpperCase() || null;
}

function extractOriginalPrice(value: string) {
  const price = normalizeRupee(value).match(/\boriginal\s*([₹?]?\s*[\d,]+)/i)?.[1]?.replace(/\s+/g, "") || null;
  return price ? normalizeCurrencyText(price) : null;
}

function extractPrimaryPrice(value: string) {
  const normalized = normalizeRupee(value);
  const starting = normalized.match(/\bStarting\s+from\s+[₹?]?\s*[\d,]+/i)?.[0];
  if (starting) return normalizeCurrencyText(starting.replace(/\s+₹/, " ₹"));
  const sessions = normalized.match(/\b\d+\s+Sessions?\s+[₹?]?\s*[\d,]+/i)?.[0];
  if (sessions) return normalizeCurrencyText(sessions.replace(/\s+₹/, " ₹"));
  const rupee = normalized.match(/[₹?]\s*[\d,]+/)?.[0];
  return rupee ? normalizeCurrencyText(rupee.replace(/\s+/g, "")) : null;
}

function extractSharedVisualStyle(prompt: string) {
  const normalized = normalizeRupee(prompt);
  const firstOfferIndex = normalized.search(/^\s*[-*]?\s*[^:\n]+?\s+(?:[—–-]|\?)\s+.*(?:[₹?]|\boriginal\b|\d{3,})/im);
  const source = firstOfferIndex > 0 ? normalized.slice(0, firstOfferIndex) : normalized.slice(0, 900);
  return cleanSpaces(
    source
      .replace(/\beach\s+offer\s+\d{1,2}\s+creatives?\b/gi, "")
      .replace(/Generate multiple[^:]+:/gi, "")
      .slice(0, 900),
  );
}

function extractLineOfferBuckets(prompt: string, perOfferCount: number | null, globalDiscount: string | null): OfferBucket[] {
  return normalizeRupee(prompt)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^[-*]\s*/, ""))
    .reduce<OfferBucket[]>((items, line) => {
      const match = line.match(/^(.+?)\s+(?:[—–-]|\?)\s+(.+)$/);
      if (!match || !/([₹?]|\boriginal\b|\d{3,})/i.test(match[2])) return items;
      const treatmentName = cleanSpaces(match[1]);
      const detail = cleanSpaces(match[2]);
      const priceText = extractPrimaryPrice(detail);
      const originalPriceText = extractOriginalPrice(detail);
      const discountText = detail.match(/\b\d{1,2}%\s*OFF\b/i)?.[0].toUpperCase() || globalDiscount;
      const offer = [priceText, originalPriceText ? `original ${originalPriceText}` : null, discountText].filter(Boolean).join(", ");
      return [
        ...items,
        {
        name: treatmentName,
        treatmentName,
        priceText,
        originalPriceText,
        discountText,
        count: perOfferCount && perOfferCount > 0 ? perOfferCount : 1,
        offer: offer || detail,
        raw: line,
        },
      ];
    }, []);
}

function hasLineOfferList(prompt: string) {
  return extractLineOfferBuckets(prompt, null, null).length > 0;
}

function extractOfferBuckets(prompt: string, perOfferCount: number | null, globalDiscount: string | null) {
  const lineBuckets = extractLineOfferBuckets(prompt, perOfferCount, globalDiscount);
  if (lineBuckets.length) return lineBuckets;

  const normalized = cleanSpaces(normalizeRupee(prompt).replace(/₹/g, ""));
  const matches = Array.from(normalized.matchAll(/(?:^|[,.;:])\s*(\d{1,2})\s+([^,.;]+)/gi));
  return matches.map((match) => {
    const count = Number(match[1]);
    const raw = cleanSpaces(match[2]);
    const price = raw.match(/(?:rs\.?\s*)?(\d{3,})(?:\s*\/-|\/-)?/i)?.[1];
    const discount = raw.match(/(?:flat\s*)?\d{1,2}%\s*off/i)?.[0];
    const product = titleCase(
      raw
        .replace(/\bads?\b/gi, "")
        .replace(/(?:rs\.?\s*)?\d{3,}(?:\s*\/-|\/-)?/gi, "")
        .replace(/(?:flat\s*)?\d{1,2}%\s*off/gi, "")
        .replace(/\bstarts?\s*(from)?\b/gi, "")
        .replace(/\bper session\b/gi, "")
        .replace(/\bup to\b/gi, "up to")
        .replace(/\bofrf\b/gi, "off"),
    );
    const discountText = discount?.replace(/ofrf/i, "off").toUpperCase() || globalDiscount;
    const offerParts = [price ? `starts at ${price}` : "", discount ? discount.replace(/ofrf/i, "off") : ""].filter(Boolean);
    return {
      name: product || "Campaign Offer",
      count: Number.isFinite(count) && count > 0 ? count : 1,
      treatmentName: product || "Campaign Offer",
      priceText: price || null,
      originalPriceText: null,
      discountText,
      offer: offerParts.length ? offerParts.join(", ") : raw,
      raw,
    };
  });
}

function inferPurpose(platform: string, objective: string, bucket: string) {
  if (/story/i.test(platform)) return "Story Creative";
  if (/offer|discount|sale|laser|hydrafacial|weight|panchakarma|price/i.test(`${objective} ${bucket}`)) return "Offer Creative";
  if (/health|skin|clinic|care|panchakarma|weight|facial|contouring|acne/i.test(`${objective} ${bucket}`)) return "Healthcare Ad";
  if (/instagram/i.test(platform)) return "Instagram Post";
  if (/facebook/i.test(platform)) return "Facebook Post";
  return "Meta Ad";
}

function stageForIndex(index: number) {
  return ["Awareness", "Consideration", "Conversion", "Retargeting"][index % 4];
}

function buildCopy(bucket: OfferBucket, angle: string, clientName: string, complianceNotes?: string | null) {
  const product = bucket.name || "Treatment";
  const safeOffer = cleanSpaces(bucket.offer || "");
  const complianceSuffix = complianceNotes ? ` ${complianceNotes}` : "";
  const headlineByAngle: Record<string, string> = {
    "Problem-solution": `${product} Made Easier`,
    "Price/offer-led": `${product} Offer`,
    "Result/desire-led": `Glow With ${product}`,
    "Trust/proof-led": `Expert ${product} Care`,
    "Urgency/scarcity": `${product} Booking Open`,
    "Educational/explainer": `Why Choose ${product}?`,
  };
  return {
    headline: headlineByAngle[angle] || `${product} Offer`,
    subheadline: safeOffer ? `${safeOffer}. Designed for confident bookings.` : `A clear reason to book ${clientName}.`,
    cta: /lead|booking|appointment|consult/i.test(complianceNotes || "") ? "Book Consultation" : "Book Now",
    offer: safeOffer,
    caption: `${headlineByAngle[angle] || product} at ${clientName}. ${safeOffer} Book your consultation today.${complianceSuffix}`.trim(),
    primaryText: `${angle}: promote only ${product}. One creative must contain only this offer: ${product}. Do not mention any other treatment, service, price, or discount. Use a clear benefit, readable offer, credible CTA, and brand-safe claim language.${complianceSuffix}`.trim(),
  };
}

export function buildCampaignPlan(input: CampaignPlanInput) {
  const requestedTotal = Math.max(1, Math.min(60, Math.round(input.totalCreatives || 30)));
  const perOfferCount = detectPerOfferCount(input.prompt);
  const globalDiscount = detectGlobalDiscount(input.prompt);
  const sharedVisualStyle = extractSharedVisualStyle(input.prompt);
  const promptPlatform = /instagram/i.test(input.prompt) ? ["Instagram"] : null;
  const promptDimension = /\b(square|1:1)\b/i.test(input.prompt) ? ["1:1"] : null;
  const platforms = promptPlatform || (input.platforms.length ? input.platforms : DEFAULT_PLATFORMS);
  const dimensions = promptDimension || (input.dimensions.length ? input.dimensions : DEFAULT_DIMENSIONS);
  const extracted = extractOfferBuckets(input.prompt, perOfferCount, globalDiscount);
  const lineOfferList = hasLineOfferList(input.prompt);
  const ideationRules = input.ideationRules || [];
  const requiredIdeationText = ideationRules.filter((rule) => rule.required).map((rule) => rule.instruction);
  const explicitOfferAllocation = Boolean(extracted.length && (perOfferCount || lineOfferList));
  const total = explicitOfferAllocation ? extracted.reduce((sum, bucket) => sum + bucket.count, 0) : requestedTotal;
  const buckets = extracted.length
    ? extracted
    : [{ name: `${input.clientName} Monthly Campaign`, count: total, offer: input.prompt, raw: input.prompt }];

  let plannedBuckets = buckets.flatMap((bucket) => Array.from({ length: bucket.count }, () => bucket));
  let fillerIndex = 0;
  while (!explicitOfferAllocation && plannedBuckets.length < total) {
    plannedBuckets.push({
      name: FILLER_BUCKETS[fillerIndex % FILLER_BUCKETS.length],
      treatmentName: FILLER_BUCKETS[fillerIndex % FILLER_BUCKETS.length],
      count: 1,
      offer: "Build trust, consultation intent, and brand recall",
      raw: "planner filler",
    });
    fillerIndex += 1;
  }
  plannedBuckets = plannedBuckets.slice(0, total);

  const creatives: PlannedCampaignCreative[] = plannedBuckets.map((bucket, index) => {
    const angle = ANGLES[index % ANGLES.length];
    const platform = platforms[index % platforms.length];
    const dimension = dimensions[index % dimensions.length];
    const copy = buildCopy(bucket, angle, input.clientName, [input.complianceNotes, ...requiredIdeationText].filter(Boolean).join(" "));
    return {
      sortOrder: index + 1,
      calendarDate: formatDateInput(addDays(input.startDate, index)),
      offerBucket: bucket.name,
      treatmentName: bucket.treatmentName || bucket.name,
      priceText: bucket.priceText || null,
      originalPriceText: bucket.originalPriceText || null,
      discountText: bucket.discountText || null,
      visualDirection: sharedVisualStyle,
      platform,
      purpose: inferPurpose(platform, input.objective, bucket.name),
      dimension,
      funnelStage: stageForIndex(index),
      hookAngle: angle,
      ...copy,
    };
  });

  const strategy: CampaignStrategyPlan = {
    summary: `${input.clientName} ${total}-creative monthly campaign for ${input.objective}, built from ${buckets.length} offer bucket${buckets.length === 1 ? "" : "s"} with one-offer-per-creative allocation across the funnel.`,
    researchNotes: "",
    offerBuckets: buckets,
    sharedVisualStyle,
    oneOfferRule: "One creative = one offer only. Never combine two treatments, prices, discounts, or services in the same creative unless the prompt explicitly says combo offer.",
    audienceSegments: [
      `${input.clientIndustry} high-intent prospects`,
      "Warm audiences comparing offers",
      "Retargeting audiences who need a booking push",
    ],
    funnelMix: ["Awareness hooks", "Consideration proof", "Conversion offer clarity", "Retargeting urgency"],
    ctaStrategy: "Use direct booking CTAs for offer ads, softer consultation CTAs for healthcare/beauty claims, and keep pricing readable.",
    complianceGuardrails: [
      "Avoid guaranteed medical or body result claims.",
      "Use 'up to' carefully and keep eligibility implied by consultation.",
      "Avoid unrealistic before/after promises.",
      "Keep price, offer, CTA, and terms-style wording readable.",
      "Never place multiple separate treatment offers inside one creative.",
    ],
    ideationApplied: ideationRules.map((rule) => `${rule.required ? "Required" : "Optional"} ${rule.category}: ${rule.instruction}`),
    warnings: ideationRules
      .filter((rule) => rule.required && /phone|location|address|area/i.test(rule.instruction))
      .map((rule) => `Required ${rule.category.toLowerCase()} rule must appear in generated copy/design: ${rule.instruction}`),
  };

  return { strategy, creatives };
}

export function safeCampaignPurpose(value: string) {
  return labelToEnum(value);
}
