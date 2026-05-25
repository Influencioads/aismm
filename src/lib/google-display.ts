import { CREATIVE_ORIGINALITY_POLICY, ORIGINALITY_NEGATIVE_PROMPTS, CAMPAIGN_ORIGINALITY_REQUIREMENTS } from "./creative-originality";
import { BRAND_CONSISTENCY_POLICY } from "./brand-consistency";

export type GoogleDisplayClient = {
  name: string;
  industry: string;
  brandColors: string[];
  fonts: string[];
  guidelinesText?: string | null;
  memoryInstructions?: string | null;
};

export type GoogleDisplayPlanInput = {
  client: GoogleDisplayClient;
  brief: string;
  objective: string;
  audience: string;
  offer?: string | null;
  landingPageUrl?: string | null;
  tone: string;
  complianceNotes?: string | null;
  ideationRules?: Array<{ category: string; instruction: string; required: boolean; appliesTo: string }>;
};

export type GoogleDisplayCreativePlan = {
  sortOrder: number;
  width: number;
  height: number;
  format: "PNG" | "JPG";
  angle: string;
  psychology: string;
  headline: string;
  subheadline: string;
  description: string;
  cta: string;
  supportingCopy: string;
  microCopy: string;
  visualDirection: string;
  imagePrompt: string;
  audienceIntent: string;
  funnelStage: string;
  emotionalTrigger: string;
  conversionReasoning: string;
};

export type GoogleDisplayPlan = {
  strategy: {
    summary: string;
    research: string[];
    responsiveNotes: string[];
    policyGuardrails: string[];
    brandAssetsUsed: {
      colors: string[];
      fonts: string[];
      phoneNumbers: string[];
      locations: string[];
    };
  };
  responsiveAssets: {
    shortHeadlines: string[];
    longHeadlines: string[];
    descriptions: string[];
    ctas: string[];
    logoSafeNotes: string[];
  };
  creatives: GoogleDisplayCreativePlan[];
};

export const GOOGLE_DISPLAY_DIMENSIONS = [
  { width: 1200, height: 628, count: 3, label: "Responsive landscape" },
  { width: 1200, height: 1200, count: 3, label: "Responsive square" },
  { width: 300, height: 250, count: 2, label: "Medium rectangle" },
  { width: 336, height: 280, count: 2, label: "Large rectangle" },
  { width: 728, height: 90, count: 2, label: "Leaderboard" },
  { width: 970, height: 250, count: 2, label: "Billboard" },
  { width: 970, height: 90, count: 1, label: "Large leaderboard" },
  { width: 250, height: 250, count: 1, label: "Square" },
  { width: 320, height: 50, count: 1, label: "Mobile banner" },
  { width: 320, height: 100, count: 2, label: "Large mobile banner" },
  { width: 300, height: 50, count: 1, label: "Mobile compact banner" },
] as const;

const ANGLES = [
  ["Social proof", "Reduce risk with visible credibility.", "Belonging", "Consideration", "testimonial-inspired premium proof layout with one calm hero subject"],
  ["Authority", "Borrow confidence from expertise and brand competence.", "Confidence", "Consideration", "expert-led composition with structured information zones"],
  ["Urgency", "Create a timely reason to act without fake pressure.", "Timeliness", "Conversion", "high-contrast offer panel with clean deadline cue"],
  ["Scarcity", "Frame availability as limited but credible.", "Access", "Conversion", "reservation-style layout with compact availability marker"],
  ["Pain point", "Name the frustration and present the brand as the simpler path.", "Relief", "Awareness", "problem-solution split with branded resolution"],
  ["Transformation", "Show a credible move from uncertainty to clarity.", "Progress", "Consideration", "aspirational progress mood without before-after claims"],
  ["Trust", "Make the brand feel safe, established, and easy to choose.", "Safety", "Retargeting", "clean trust badge composition with warm human-centered imagery"],
  ["Product focus", "Let the product or service carry the message quickly.", "Clarity", "Decision", "single product or service focal point with crisp feature callouts"],
  ["Lifestyle", "Place the offer inside the audience's desired identity.", "Aspiration", "Awareness", "natural lifestyle scene with premium lighting"],
  ["Minimalist premium", "Use restraint to imply quality and reduce cognitive load.", "Ease", "Awareness", "luxury whitespace and single focal subject"],
  ["Comparison", "Clarify why this choice feels easier than alternatives.", "Certainty", "Decision", "clean comparison structure with no competitor names"],
  ["Retargeting reminder", "Reconnect with warm intent and remove hesitation.", "Recognition", "Retargeting", "familiar brand reminder layout with compact offer recall"],
  ["Instant gratification", "Make the next step feel quick and achievable.", "Momentum", "Conversion", "action-forward layout with strong first-read benefit"],
  ["Curiosity", "Create a clean information gap without clickbait.", "Discovery", "Traffic", "editorial hook layout with intriguing product crop"],
  ["Value proposition", "Compress the strongest reason to choose into one glance.", "Value", "Decision", "benefit-first composition with one proof point"],
  ["Emotional storytelling", "Make the audience feel understood before asking for action.", "Empathy", "Awareness", "cinematic human moment with restrained copy"],
  ["Feature spotlight", "Turn one feature into a concrete buying reason.", "Specificity", "Consideration", "single feature spotlight with magnified detail"],
  ["Offer focused", "Make the promotion instantly legible and credible.", "Savings", "Conversion", "offer badge and price-value hierarchy"],
  ["Brand recall", "Build memory through distinctive brand assets and simplicity.", "Familiarity", "Awareness", "brand-led composition using colors and memorable imagery"],
  ["Lead magnet", "Lower friction by offering an easy first step.", "Low commitment", "Lead Generation", "consultation-style value layout without fake button UI"],
] as const;

function cleanSpaces(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function trimTo(value: string | null | undefined, maxLength: number) {
  const clean = cleanSpaces(value || "");
  if (clean.length <= maxLength) return clean;
  return clean.slice(0, maxLength - 1).replace(/\s+\S*$/, "").trim() || clean.slice(0, maxLength - 1).trim();
}

function dimensionSequence() {
  return GOOGLE_DISPLAY_DIMENSIONS.flatMap((dimension) =>
    Array.from({ length: dimension.count }, () => ({
      width: dimension.width,
      height: dimension.height,
      label: dimension.label,
    })),
  );
}

function isCompactBanner(width: number, height: number) {
  return height <= 100 || width / height >= 4;
}

function headlineFor(angle: string, input: GoogleDisplayPlanInput, width: number, height: number) {
  const topic = trimTo(input.offer || input.brief, 18);
  const byAngle: Record<string, string> = {
    "Social proof": "Trusted Choice",
    Authority: "Expert-Led Care",
    Urgency: "Book This Week",
    Scarcity: "Limited Slots",
    "Pain point": "Need A Simpler Way?",
    Transformation: "Feel The Difference",
    Trust: "Choose With Confidence",
    "Product focus": topic,
    Lifestyle: "Made For Your Day",
    "Minimalist premium": "Premium, Made Simple",
    Comparison: "Why Choose Us",
    "Retargeting reminder": "Still Interested?",
    "Instant gratification": "Start Today",
    Curiosity: "See What Fits",
    "Value proposition": "More Value, Less Guesswork",
    "Emotional storytelling": "Feel Ready Again",
    "Feature spotlight": "One Clear Benefit",
    "Offer focused": topic,
    "Brand recall": input.client.name,
    "Lead magnet": "Get Started Easily",
  };
  return trimTo(byAngle[angle] || topic, isCompactBanner(width, height) ? 24 : 30);
}

function descriptionFor(angle: string, input: GoogleDisplayPlanInput, width: number, height: number) {
  const offer = input.offer ? `${input.offer}. ` : "";
  const base = `${offer}${input.objective} for ${input.audience}.`;
  const prefix: Record<string, string> = {
    "Social proof": "A credible next step from a brand people can remember.",
    Authority: "Clear expertise, clean design, and a focused reason to act.",
    Urgency: "A timely offer with a simple next step.",
    Scarcity: "Limited availability framed with honest, calm urgency.",
    "Pain point": "Make the decision feel easier and more confident.",
    Transformation: "Show progress without exaggerated promises.",
    Trust: "Reduce hesitation with proof, clarity, and brand polish.",
    "Product focus": "Put the service and offer at the center.",
  };
  return trimTo(prefix[angle] || base, isCompactBanner(width, height) ? 58 : 80);
}

function safeCta(input: GoogleDisplayPlanInput, funnelStage: string) {
  const source = `${input.objective} ${input.brief}`.toLowerCase();
  if (/shop|buy|order|purchase|sale/.test(source)) return "Shop Now";
  if (/download|guide|ebook|lead magnet/.test(source)) return "Get Guide";
  if (/call|consult|appointment|booking|book|lead/.test(source) || /conversion|retargeting|lead/i.test(funnelStage)) return "Book Now";
  if (/traffic|visit|learn/.test(source)) return "Learn More";
  return "Get Started";
}

export function buildGoogleDisplayPlan(input: GoogleDisplayPlanInput): GoogleDisplayPlan {
  const requiredRules = input.ideationRules?.filter((rule) => rule.required).map((rule) => rule.instruction) || [];
  const creatives = dimensionSequence().map((dimension, index) => {
    const [angle, psychology, trigger, funnelStage, visual] = ANGLES[index % ANGLES.length];
    const headline = headlineFor(angle, input, dimension.width, dimension.height);
    const subheadline = isCompactBanner(dimension.width, dimension.height) ? "" : trimTo(input.offer || input.objective, 44);
    const description = descriptionFor(angle, input, dimension.width, dimension.height);
    const cta = safeCta(input, funnelStage);
    const supportingCopy = isCompactBanner(dimension.width, dimension.height) ? "" : trimTo(`${psychology} ${input.offer || input.brief}`, 68);
    const microCopy = isCompactBanner(dimension.width, dimension.height) ? trimTo(input.offer || input.client.name, 28) : "Terms and details on landing page";
    const visualDirection = [
        `Google Display ${dimension.width}x${dimension.height}`,
        angle,
        input.tone,
        "brand-safe layout",
        "distinct from adjacent display assets",
        CREATIVE_ORIGINALITY_POLICY,
        BRAND_CONSISTENCY_POLICY,
      ].join("; ");
    const imagePrompt = [
      "Create a premium Google Display ad image.",
      `Exact final target: ${dimension.width}x${dimension.height}.`,
      `Client: ${input.client.name}, ${input.client.industry}.`,
      `Angle: ${angle}. Psychology: ${psychology}`,
      `Headline text: ${headline}.`,
      subheadline ? `Subheadline text: ${subheadline}.` : null,
      `CTA text: ${cta}.`,
      `Visual direction: ${visualDirection}`,
      `Audience: ${input.audience}. Objective: ${input.objective}.`,
      input.offer ? `Offer: ${input.offer}.` : null,
      input.landingPageUrl ? `Landing page alignment: ${input.landingPageUrl}.` : null,
      input.complianceNotes ? `Compliance notes: ${input.complianceNotes}.` : null,
      requiredRules.length ? `Required brand rules: ${requiredRules.join(" | ")}.` : null,
      "Keep text readable, sentence case, no fake UI controls, no clickbait, no unsupported guarantees, no collage layout, no rounded export edges, and no cluttered borders.",
      ORIGINALITY_NEGATIVE_PROMPTS,
    ]
      .filter(Boolean)
      .join(" ");
    return {
      sortOrder: index + 1,
      width: dimension.width,
      height: dimension.height,
      format: "PNG" as const,
      angle,
      psychology,
      headline,
      subheadline,
      description,
      cta,
      supportingCopy,
      microCopy,
      visualDirection,
      imagePrompt,
      audienceIntent: `${input.audience}: ${psychology}`,
      funnelStage,
      emotionalTrigger: trigger,
      conversionReasoning: `${angle} creative supports ${input.objective} by using ${trigger.toLowerCase()} while keeping the next action clear and policy-safe.`,
    };
  });

  return {
    strategy: {
      summary: `${input.client.name} Google Display batch with 20 final assets across responsive, desktop, square, and mobile placements for ${input.objective}.`,
      research: [
        `Industry pattern: ${input.client.industry} ads need fast comprehension, credible proof, and mobile-safe hierarchy.`,
        "Google Display pattern: static sizes need visible focal points; responsive assets need separate text assets and image-safe composition.",
        "Conversion pattern: rotate offer, proof, trust, lifestyle, urgency, and retargeting angles to avoid creative fatigue.",
      ],
      responsiveNotes: [
        "Use separate Google Ads headlines/descriptions with the image assets so text is not repeated excessively.",
        "Avoid fake button graphics inside responsive image assets.",
        "Keep product/service imagery as the focus and avoid empty space exceeding the useful composition.",
      ],
      policyGuardrails: [
        "Avoid misleading claims, unverifiable guarantees, sensational language, and all-caps spam.",
        "Use honest urgency only when supported by the offer or landing page.",
        "For healthcare, beauty, finance, and regulated categories, keep claims conservative and supportable.",
      ],
      brandAssetsUsed: {
        colors: input.client.brandColors,
        fonts: input.client.fonts,
        phoneNumbers: [],
        locations: [],
      },
    },
    responsiveAssets: {
      shortHeadlines: [
        trimTo(`${input.client.name} Offer`, 30),
        trimTo(headlineFor("Trust", input, 1200, 628), 30),
        trimTo(headlineFor("Urgency", input, 1200, 628), 30),
        trimTo(headlineFor("Value proposition", input, 1200, 628), 30),
        trimTo(headlineFor("Lead magnet", input, 1200, 628), 30),
      ],
      longHeadlines: [
        trimTo(`${input.client.name} makes your next step simple`, 90),
        trimTo(`A premium ${input.client.industry} choice for ${input.audience}`, 90),
        trimTo(`${input.offer || input.brief} with clear details before you decide`, 90),
        trimTo(`Discover a polished, credible way to ${input.objective.toLowerCase()}`, 90),
        trimTo("Built for people comparing options and ready to act", 90),
      ],
      descriptions: [
        trimTo(descriptionFor("Trust", input, 1200, 628), 80),
        trimTo(descriptionFor("Offer focused", input, 1200, 628), 80),
        trimTo(descriptionFor("Lifestyle", input, 1200, 628), 80),
        trimTo(descriptionFor("Comparison", input, 1200, 628), 80),
        trimTo(descriptionFor("Retargeting reminder", input, 1200, 628), 80),
      ],
      ctas: ["Learn More", "Book Now", "Get Started", "Shop Now", "Contact Us"],
      logoSafeNotes: [
        "Use the uploaded logo as a separate Google Ads logo asset where possible.",
        "Do not place logos near edges or over busy image details.",
        "Keep image text and separate ad text from repeating the same words too often.",
      ],
    },
    creatives,
  };
}

function containsAllowedValue(value: string, sourceText: string) {
  return sourceText.toLowerCase().includes(value.toLowerCase());
}

export function validateGoogleDisplayPlan(
  plan: ReturnType<typeof buildGoogleDisplayPlan>,
  context: { client: GoogleDisplayClient; sourceText: string; tone?: string | null },
) {
  const errors: string[] = [];
  const allowedColors = context.client.brandColors.map((item) => item.trim().toLowerCase());
  const allowedFonts = context.client.fonts.map((item) => item.trim().toLowerCase());
  const allowedSource = [context.sourceText, context.client.guidelinesText, context.client.memoryInstructions].filter(Boolean).join(" ");

  if (plan.creatives.length !== 20) errors.push(`Planner returned ${plan.creatives.length} assets, expected 20.`);
  for (const color of plan.strategy.brandAssetsUsed.colors) {
    if (!allowedColors.includes(color.trim().toLowerCase())) errors.push(`Planner invented brand color: ${color}`);
  }
  for (const font of plan.strategy.brandAssetsUsed.fonts) {
    if (!allowedFonts.includes(font.trim().toLowerCase())) errors.push(`Planner invented brand font: ${font}`);
  }
  for (const phone of plan.strategy.brandAssetsUsed.phoneNumbers) {
    if (!containsAllowedValue(phone.replace(/[^\d+]/g, ""), allowedSource.replace(/[^\d+]/g, ""))) errors.push(`Planner invented phone number: ${phone}`);
  }
  for (const location of plan.strategy.brandAssetsUsed.locations) {
    if (!containsAllowedValue(location, allowedSource)) errors.push(`Planner invented location: ${location}`);
  }
  for (let index = 1; index < plan.creatives.length; index += 1) {
    if (plan.creatives[index - 1].angle === plan.creatives[index].angle) errors.push(`Duplicate adjacent creative angle: ${plan.creatives[index].angle}`);
  }
const COMPLIANCE_VIOLATIONS = [
  /\bguaranteed\b/i,
  /\bcure\b/i,
  /\binstant results\b/i,
  /\b100%\s*(?:results|safe)\b/i,
  /\bpermanent cure\b/i,
  /\bno side effects\b/i,
  /\beliminate\s+\w+\s+completely\b/i,
  /\bcomplete reversal\b/i,
  /\bscientific proof to cure\b/i,
  /\bperfect skin\b/i,
];

  plan.creatives.forEach((creative) => {
    const text = `${creative.headline} ${creative.description}`.toLowerCase();
    for (const pattern of COMPLIANCE_VIOLATIONS) {
      if (pattern.test(text)) {
        errors.push(`Creative ${creative.sortOrder} contains compliance-violating claims matching pattern: ${pattern.source}`);
      }
    }
  });

  if (context.tone) {
    const toneLower = context.tone.toLowerCase();
    const planTextLower = [
      plan.strategy.summary,
      ...plan.creatives.map(c => `${c.headline} ${c.description}`),
      ...plan.responsiveAssets.shortHeadlines,
      ...plan.responsiveAssets.longHeadlines,
      ...plan.responsiveAssets.descriptions
    ].join(" ").toLowerCase();

    if (toneLower.includes("luxury") || toneLower.includes("premium")) {
      const cheapWords = ["cheap", "budget-friendly", "flat discount", "insane deal", "steal this", "dirt cheap"];
      for (const word of cheapWords) {
        if (planTextLower.includes(word)) {
          errors.push(`Planner used off-brand low-end wording "${word}" for premium/luxury brand tone.`);
        }
      }
    }
  }

  return errors;
}

export function buildGoogleDisplayImagePrompt(input: GoogleDisplayPlanInput, creative: GoogleDisplayCreativePlan) {
  return [
    "Role: senior Google Display Ads performance designer and conversion-focused creative director.",
    CREATIVE_ORIGINALITY_POLICY,
    CAMPAIGN_ORIGINALITY_REQUIREMENTS,
    "",
    "Client brand kit:",
    `Client: ${input.client.name}. Industry: ${input.client.industry}.`,
    `Allowed brand colors: ${input.client.brandColors.join(", ")}.`,
    `Allowed font inspiration: ${input.client.fonts.join(", ")}.`,
    `Guidelines: ${input.client.guidelinesText || "Premium, clear, brand-safe display advertising."}`,
    `Client memory: ${input.client.memoryInstructions || "None saved."}`,
    "",
    "Campaign:",
    `Brief: ${input.brief}`,
    `Objective: ${input.objective}. Audience: ${input.audience}. Tone: ${input.tone}.`,
    input.offer ? `Offer: ${input.offer}.` : null,
    input.landingPageUrl ? `Landing page must match: ${input.landingPageUrl}.` : null,
    input.complianceNotes ? `Compliance notes: ${input.complianceNotes}.` : null,
    "",
    "Creative row:",
    `Dimension: ${creative.width}x${creative.height}.`,
    `Creative angle: ${creative.angle}.`,
    `Target psychology: ${creative.psychology}. Emotional trigger: ${creative.emotionalTrigger}.`,
    `Headline: ${creative.headline}.`,
    creative.subheadline ? `Subheadline: ${creative.subheadline}.` : null,
    `CTA: ${creative.cta}.`,
    `Supporting copy: ${creative.supportingCopy || creative.description}.`,
    `Visual direction: ${creative.visualDirection}.`,
    `Conversion reasoning: ${creative.conversionReasoning}.`,
    "",
    "Google Display policy and design rules:",
    "Use exact-size safe composition, mobile readability, clear visual hierarchy, high contrast, and no rounded borders.",
    "Avoid fake UI buttons, deceptive download/play/close controls, sensational claims, all-caps spam, excessive text, cluttered collage layouts, and unsupported guarantees.",
    "Text must be spelled correctly and fit inside safe margins. Keep logo use subtle; Google can use a separate logo asset.",
    ORIGINALITY_NEGATIVE_PROMPTS,
  ]
    .filter(Boolean)
    .join("\n");
}
