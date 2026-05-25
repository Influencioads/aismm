import type { CampaignPlanInput, CampaignStrategyPlan, PlannedCampaignCreative } from "./campaign";
import { CREATIVE_ORIGINALITY_POLICY } from "./creative-originality";

export type OrganicMeta = {
  dayNumber: number;
  contentType: string;
  contentTheme: string;
  contentObjective: string;
  emotionalTrigger: string;
  hook: string;
  captionDirection: string;
  memeReferenceFormat: string;
  audiencePsychologyAngle: string;
  engagementGoal: string;
  visualDirection: string;
  imageGenerationPrompt: string;
  formatRecommendation: string;
  trendRelevance: string;
  viralProbabilityReasoning: string;
  bestPostingTiming: string;
  communityInteractionAngle: string;
  commentBaitStrategy: string;
  saveShareTrigger: string;
  culturalRelevanceLayer: string;
};

export type OrganicCalendarMeta = OrganicMeta;

export type OrganicCarouselSlidePlan = {
  sortOrder: number;
  slideTitle: string;
  mainCopy: string;
  designInstructions: string;
  visualComposition: string;
  typographyDirection: string;
  colorUsage: string;
  iconSuggestions: string;
  imagePromptDirection: string;
  transitionIdea: string;
};

export type OrganicPlannedCreative = PlannedCampaignCreative & {
  organicMeta: OrganicMeta;
  assetFormat?: "single_image" | "carousel";
  carouselSlideCount?: number;
  carouselPlan?: OrganicCarouselSlidePlan[];
};

export type PlannedOrganicCreative = OrganicPlannedCreative;

export type OrganicStrategyPlan = CampaignStrategyPlan & {
  activatedLayers: string[];
  contentMix: Record<string, number>;
  researchSummary: string[];
  trendSignals: string[];
  audiencePsychology: string[];
  organicGrowthStrategy: string[];
  viralityGuardrails: string[];
};

export type OrganicContentCalendarPlan = {
  strategy: OrganicStrategyPlan;
  creatives: OrganicPlannedCreative[];
};

const CONTENT_MIX = [
  { type: "relatable/meme", count: 11 },
  { type: "community engagement", count: 6 },
  { type: "educational/value", count: 5 },
  { type: "behind-the-scenes", count: 3 },
  { type: "trend/reactive", count: 3 },
  { type: "subtle product integration", count: 2 },
];

const ORIGINALITY_ANGLES = [
  "POV relatable tension",
  "tiny confession",
  "comment-section debate",
  "myth-busting mini lesson",
  "behind-the-chair moment",
  "soft community question",
  "trend remix",
  "save-worthy checklist",
];

function addDays(date: string, days: number) {
  const base = date ? new Date(`${date}T00:00:00.000Z`) : new Date();
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

function contentTheme(type: string, industry: string, index: number) {
  const themes: Record<string, string[]> = {
    "relatable/meme": ["when your routine has plot twists", "the group chat skincare diagnosis", "before-the-event panic"],
    "community engagement": ["audience hot takes", "this-or-that routine choices", "ask the local community"],
    "educational/value": ["simple myth correction", "what to ask before booking", "ingredient and routine clarity"],
    "behind-the-scenes": ["team prep ritual", "real workspace moment", "quiet expert process"],
    "trend/reactive": ["creator trend adapted to care", "culture moment reaction", "format remix without forcing it"],
    "subtle product integration": ["soft service mention", "natural proof moment", "low-pressure solution context"],
  };
  return themes[type]?.[index % themes[type].length] || `${industry} community moment`;
}

export function buildOrganicContentCalendar(input: CampaignPlanInput) {
  const total = Math.max(1, Math.min(60, Math.round(input.totalCreatives || 30)));
  const contentTypes = CONTENT_MIX.flatMap((item) => Array.from({ length: item.count }, () => item.type)).slice(0, total);
  const platforms = input.platforms.length ? input.platforms : ["Instagram", "Threads", "Facebook"];
  const dimensions = input.dimensions.length ? input.dimensions : ["4:5", "9:16", "1:1"];

  const creatives: OrganicPlannedCreative[] = contentTypes.map((contentType, index) => {
    const dayNumber = index + 1;
    const theme = contentTheme(contentType, input.clientIndustry, index);
    const angle = ORIGINALITY_ANGLES[index % ORIGINALITY_ANGLES.length];
    const platform = platforms[index % platforms.length];
    const dimension = dimensions[index % dimensions.length];
    const hook = `${angle}: ${theme}`;
    const imageGenerationPrompt = [
      "creator-native organic social image",
      contentType,
      theme,
      "human phone-camera realism",
      "not an ad banner",
      "fresh composition",
      CREATIVE_ORIGINALITY_POLICY,
    ].join(", ");

    return {
      sortOrder: dayNumber,
      calendarDate: addDays(input.startDate, index),
      offerBucket: contentType,
      treatmentName: null,
      priceText: null,
      originalPriceText: null,
      discountText: null,
      visualDirection: imageGenerationPrompt,
      platform,
      purpose: `${platform} Organic Post`,
      dimension,
      funnelStage: "Community",
      hookAngle: angle,
      headline: hook,
      subheadline: "",
      cta: "",
      offer: "",
      caption: `Organic mode: ${theme}. Make people feel seen before asking for interaction.`,
      primaryText: `Organic mode for ${input.clientName}: entertain, educate, or invite conversation without sales-banner language. Use a distinct ${angle} structure for this row.`,
      organicMeta: {
        dayNumber,
        contentType,
        contentTheme: theme,
        contentObjective: contentType === "educational/value" ? "teach something useful" : "build trust and community memory",
        emotionalTrigger: contentType === "relatable/meme" ? "relief through relatability" : "low-pressure belonging",
        hook,
        captionDirection: "creator-style caption with natural rhythm",
        memeReferenceFormat: contentType.includes("meme") ? "POV reaction meme" : "platform-native native post format",
        audiencePsychologyAngle: "Specificity makes the audience feel recognized",
        engagementGoal: contentType === "community engagement" ? "comments" : "shares and saves",
        visualDirection: imageGenerationPrompt,
        imageGenerationPrompt,
        formatRecommendation: dimension === "9:16" ? "reel/story" : "feed post",
        trendRelevance: "Uses familiar platform behavior without copying a stale trend.",
        viralProbabilityReasoning: "Fresh, specific organic content travels when it feels like a person made it.",
        bestPostingTiming: "8:30 PM local time",
        communityInteractionAngle: "Invite a specific, easy response.",
        commentBaitStrategy: "Ask a playful, non-spammy audience question.",
        saveShareTrigger: "Make it useful or recognizable enough to send.",
        culturalRelevanceLayer: "Internet-native, locally aware, and brand-safe.",
      },
    };
  });

  const contentMix = creatives.reduce<Record<string, number>>((totals, creative) => {
    const type = creative.organicMeta.contentType;
    return { ...totals, [type]: (totals[type] || 0) + 1 };
  }, {});

  const strategy: OrganicStrategyPlan = {
    summary: `${input.clientName} Organic Content Calendar for ${input.objective}.`,
    researchNotes: "",
    offerBuckets: CONTENT_MIX.map((item) => ({ name: item.type, count: item.count, offer: "organic content", raw: item.type })),
    sharedVisualStyle: "Creator-native organic social content with varied formats and no cloned structures.",
    oneOfferRule: "Organic content should avoid hard selling unless a subtle product integration row requires it.",
    audienceSegments: [`${input.clientIndustry} community`, "warm followers", "share-prone peer groups"],
    funnelMix: ["Relatability", "Education", "Community", "Trust"],
    ctaStrategy: "Use soft interaction prompts instead of hard ad CTAs.",
    complianceGuardrails: ["Avoid guaranteed medical or body result claims.", "Avoid ad-like urgency in organic posts."],
    ideationApplied: (input.ideationRules || []).map((rule) => `${rule.required ? "Required" : "Optional"} ${rule.category}: ${rule.instruction}`),
    warnings: [],
    contentMix,
    researchSummary: ["Use platform-native research cues without copying a specific creator."],
    trendSignals: ["Use familiar social formats, then vary the execution so it does not feel cloned."],
    audiencePsychology: ["Make the audience feel recognized before mentioning the brand."],
    organicGrowthStrategy: ["Balance shares, saves, comments, and soft trust-building across the month."],
    viralityGuardrails: ["Avoid recycled hooks, engagement bait, and forced trend-chasing."],
    activatedLayers: [
      "AI Strategy Layer",
      "Research Intelligence Layer",
      "Trend Detection Layer",
      "Audience Psychology Layer",
      "Organic Growth Layer",
      "Content Virality Prediction Layer",
      "Image Generation Layer",
      "Platform Adaptation Layer",
    ],
  };

  return { strategy, creatives };
}

export function validateOrganicCalendar(plan: { creatives: OrganicPlannedCreative[] }) {
  const adLikePhrases = ["book now", "limited offer", "buy today", "sales banner", "heavy logo", "CTA button"];
  return plan.creatives.flatMap((creative) => {
    const text = [creative.caption, creative.primaryText, creative.visualDirection, creative.organicMeta.visualDirection].join(" ").toLowerCase();
    return adLikePhrases
      .filter((phrase) => text.includes(phrase.toLowerCase()))
      .map((phrase) => `Creative ${creative.sortOrder} uses ad-like language: ${phrase}`);
  });
}
