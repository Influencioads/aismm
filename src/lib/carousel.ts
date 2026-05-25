import { z } from "zod";
import { BRAND_CONSISTENCY_POLICY } from "./brand-consistency";
import { CREATIVE_ORIGINALITY_POLICY } from "./creative-originality";

export type CarouselClient = {
  id: string;
  name: string;
  industry: string;
  logoUrl?: string | null;
  brandColors: string[];
  fonts: string[];
  guidelinesText?: string | null;
  memoryInstructions?: string | null;
};

export type CarouselInput = {
  client: CarouselClient;
  platform: string;
  slideCount: number;
  topic: string;
  contentType: string;
  toneStyle: string;
  ideationRules?: Array<{ category: string; instruction: string; required: boolean; appliesTo: string }>;
  platformRules?: string[];
};

export type SlidePlan = {
  sortOrder: number;
  slideTitle: string;
  mainCopy: string;
  designInstructions: string;
  visualComposition: string;
  typographyDirection: string;
  colorUsage: string;
  iconSuggestions: string;
  imagePrompt: string;
  transitionIdea: string;
};

export type CarouselPlan = {
  strategy: {
    summary: string;
    hookStyleUsed: string;
    psychologyUsed: string;
    brandAssetsUsed: {
      colors: string[];
      fonts: string[];
      phoneNumbers: string[];
      locations: string[];
    };
  };
  slides: SlidePlan[];
};

export const slidePlanSchema = z.object({
  sortOrder: z.number().int().positive(),
  slideTitle: z.string().min(1),
  mainCopy: z.string().min(1),
  designInstructions: z.string().min(1),
  visualComposition: z.string().min(1),
  typographyDirection: z.string().min(1),
  colorUsage: z.string().min(1),
  iconSuggestions: z.string().min(1),
  imagePrompt: z.string().min(1),
  transitionIdea: z.string().min(1),
});

export const carouselPlanSchema = z.object({
  strategy: z.object({
    summary: z.string().min(1),
    hookStyleUsed: z.string().min(1),
    psychologyUsed: z.string().min(1),
    brandAssetsUsed: z.object({
      colors: z.array(z.string()).default([]),
      fonts: z.array(z.string()).default([]),
      phoneNumbers: z.array(z.string()).default([]),
      locations: z.array(z.string()).default([]),
    }),
  }),
  slides: z.array(slidePlanSchema),
});

const hookStyles = [
  "Nobody talks about this...",
  "The biggest mistake...",
  "Here's why your content fails",
  "Do this instead",
  "3 secrets brands use",
  "Stop scrolling",
  "You're wasting time if..."
];

export function buildCarouselPrompt(input: CarouselInput): { system: string; user: string } {
  const allowedRules = input.ideationRules?.map((r) => `${r.required ? "Required" : "Optional"} (${r.category}): ${r.instruction}`).join("\n") || "None.";
  const platformRulesText = input.platformRules?.map((r) => `- Platform rule: ${r}`).join("\n") || "None.";

  const system = [
    "You are an elite creative team acting simultaneously as:",
    "1. Senior Graphic Designer - mapping out layout structure, typography hierarchy, visual flow and color contrast.",
    "2. Viral Social Media Manager - optimizing for shares, saves, comments, and swipe-through rate.",
    "3. Content Strategist - pacing the information across slides with a single core idea per slide and strong storytelling logic.",
    "4. Brand Designer - maintaining exact visual consistency, brand locks, guidelines, and colors.",
    "5. Conversion Copywriter - crafting short, punchy, high-impact hooks and CTAs.",
    "",
    "Your objective is to generate a premium social media carousel plan. You MUST return a valid JSON object. Do not include markdown formatting like ```json ... ``` around the JSON in your final raw response.",
    "",
    BRAND_CONSISTENCY_POLICY,
    "",
    CREATIVE_ORIGINALITY_POLICY
  ].join("\n");

  const user = [
    "Generate a complete carousel structure optimized for high engagement and retention.",
    "",
    "CAROUSEL DETAILS:",
    `- Client/Brand: ${input.client.name} (${input.client.industry})`,
    `- Platform: ${input.platform}`,
    `- Topic/Goal: ${input.topic}`,
    `- Content Type: ${input.contentType}`,
    `- Tone/Style: ${input.toneStyle}`,
    `- Slide Count: ${input.slideCount} slides`,
    "",
    "BRAND KIT LOCKS (YOU MUST RESPECT THESE EXACTLY AND REPORT THEM IN `brandAssetsUsed`):",
    `- Allowed colors: ${input.client.brandColors.join(", ")}`,
    `- Allowed fonts: ${input.client.fonts.join(", ")}`,
    `- Guidelines: ${input.client.guidelinesText || "None."}`,
    `- Client memory instructions: ${input.client.memoryInstructions || "None."}`,
    `- Client ideation rules:\n${allowedRules}`,
    `- Platform rules:\n${platformRulesText}`,
    "",
    "CAROUSEL INTELLIGENCE RULES:",
    "1. Hook: Slide 1 must create immediate curiosity using one of these hooks: " + hookStyles.join(", ") + ".",
    "2. Swipe optimization: Maintain open loops, curiosity gaps, visual contrast, and high pacing between slides.",
    "3. Focus: One core idea per slide. Do not clutter copy.",
    "4. Copy length: Short, punchy, mobile-readability focus.",
    "5. Alternate layouts: Design alternate layouts across slides to prevent cognitive fatigue and maintain user interest.",
    "6. CTA: The final slide must have a high-converting call to action matching the brand guidelines.",
    "7. For every slide, design a detailed AI Image Prompt to generate a premium graphic that will be used to compose the slide's visual asset.",
    "",
    "JSON OUTPUT FORMAT:",
    "{",
    '  "strategy": {',
    '    "summary": "Creative overview of the carousel campaign strategy",',
    '    "hookStyleUsed": "The specific hook style chosen",',
    '    "psychologyUsed": "Psychological trigger used to drive swipes",',
    '    "brandAssetsUsed": {',
    '      "colors": ["Hex codes from allowed colors used"],',
    '      "fonts": ["Font names from allowed fonts used"],',
    '      "phoneNumbers": ["Any allowed phone numbers mentioned in source, or empty"],',
    '      "locations": ["Any allowed locations mentioned in source, or empty"]',
    "    }",
    "  },",
    '  "slides": [',
    "    {",
    '      "sortOrder": 1,',
    '      "slideTitle": "Title of the slide",',
    '      "mainCopy": "Short punchy copy to display on the slide",',
    '      "designInstructions": "Detailed visual layout instructions",',
    '      "visualComposition": "Visual hierarchy, placement of components, alternating pattern details",',
    '      "typographyDirection": "Typography styling rules using allowed fonts",',
    '      "colorUsage": "Color mapping rules using allowed colors",',
    '      "iconSuggestions": "Graphic elements, icons, or illustrations to include",',
    '      "imagePrompt": "Detailed prompt to generate a high quality background/focal image",',
    '      "transitionIdea": "Curiosity gap/swipe trigger connecting to the next slide"',
    "    }",
    "  ]",
    "}",
    "",
    "Note: The length of the 'slides' array must be exactly " + input.slideCount + ".",
    "Ensure all copy is sentence case, matches the tone lock, and avoids low-quality words or compliance violations."
  ].join("\n");

  return { system, user };
}

export const COMPLIANCE_VIOLATIONS = [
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

export function validateCarouselPlan(
  plan: CarouselPlan,
  context: { client: CarouselClient; toneStyle: string; slideCount: number }
): string[] {
  const errors: string[] = [];
  const allowedColors = context.client.brandColors.map((c) => c.trim().toLowerCase());
  const allowedFonts = context.client.fonts.map((f) => f.trim().toLowerCase());

  if (plan.slides.length !== context.slideCount) {
    errors.push(`AI planner returned ${plan.slides.length} slides, expected ${context.slideCount}.`);
  }

  // Validate Brand Lock System
  for (const color of plan.strategy.brandAssetsUsed.colors) {
    if (!allowedColors.includes(color.trim().toLowerCase())) {
      errors.push(`Planner invented brand color: ${color}`);
    }
  }
  for (const font of plan.strategy.brandAssetsUsed.fonts) {
    if (!allowedFonts.includes(font.trim().toLowerCase())) {
      errors.push(`Planner invented brand font: ${font}`);
    }
  }

  // Check compliance terms (e.g. no guaranteed outcomes)
  const fullText = plan.slides
    .map((s) => `${s.slideTitle} ${s.mainCopy} ${s.designInstructions}`)
    .join(" ")
    .toLowerCase();

  for (const pattern of COMPLIANCE_VIOLATIONS) {
    if (pattern.test(fullText)) {
      errors.push(`Carousel plan contains compliance-violating claims matching pattern: ${pattern.source}`);
    }
  }

  // Verify premium tone wording
  const toneLower = context.toneStyle.toLowerCase();
  if (toneLower.includes("luxury") || toneLower.includes("premium")) {
    const cheapWords = ["cheap", "budget-friendly", "flat discount", "insane deal", "steal this", "dirt cheap"];
    for (const word of cheapWords) {
      if (fullText.includes(word)) {
        errors.push(`AI planner used off-brand low-end wording "${word}" for premium/luxury brand tone.`);
      }
    }
  }

  // Validate Slide sequence order, copy length, and transitions
  plan.slides.forEach((slide, index) => {
    if (slide.sortOrder !== index + 1) {
      errors.push(`Slide ${index + 1} has incorrect sortOrder: ${slide.sortOrder}`);
    }
    if (slide.mainCopy.length > 280) {
      errors.push(`Slide ${slide.sortOrder} main copy is too long (${slide.mainCopy.length} chars). Keep it under 280 characters for mobile readability.`);
    }
    if (index < plan.slides.length - 1 && (!slide.transitionIdea || slide.transitionIdea.trim().length < 5)) {
      errors.push(`Slide ${slide.sortOrder} is missing a valid transition idea to the next slide.`);
    }
  });

  // Verify Slide 1 hook quality — check for curiosity / pattern-interrupt signals,
  // not exact phrase match (AI writes creative variations, not verbatim copies).
  const slide1 = plan.slides[0];
  if (slide1) {
    const combinedSlide1 = `${slide1.slideTitle} ${slide1.mainCopy}`.toLowerCase();
    const hookTriggers = [
      "nobody", "biggest mistake", "why your", "do this", "secret", "stop", "wasting",
      "fail", "instead", "the truth", "you\'re", "what nobody", "here\'s why", "?",
      "most people", "common mistake", "never", "hidden", "finally", "warning",
      "revealed", "surprising", "shocking", "little-known", "most brands",
    ];
    const hasHook = hookTriggers.some((trigger) => combinedSlide1.includes(trigger));
    if (!hasHook) {
      errors.push(`Slide 1 must open with a scroll-stopping hook — add curiosity, surprise, or a pattern-interrupt element. Current title: "${slide1.slideTitle}"`);
    }
  }

  // Verify final slide CTA
  const finalSlide = plan.slides[plan.slides.length - 1];
  if (finalSlide) {
    const textToCheck = `${finalSlide.slideTitle} ${finalSlide.mainCopy} ${finalSlide.designInstructions} ${finalSlide.iconSuggestions}`.toLowerCase();
    const hasCta = /\b(?:comment|share|save|click|link|bio|visit|website|follow|book|register|download|sign up|join|cta)\b/i.test(textToCheck);
    if (!hasCta) {
      errors.push("The final slide must contain a call to action (e.g. comment, share, save, click link, follow).");
    }
  }

  return errors;
}
