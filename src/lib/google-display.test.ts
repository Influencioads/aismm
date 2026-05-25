import { describe, expect, it } from "vitest";
import {
  GOOGLE_DISPLAY_DIMENSIONS,
  buildGoogleDisplayPlan,
  validateGoogleDisplayPlan,
} from "./google-display";

const client = {
  name: "Glow Skin",
  industry: "Cosmetology Clinic",
  brandColors: ["#0F5F3A", "#D4AF37", "#FFFFFF"],
  fonts: ["Inter", "Playfair Display"],
  guidelinesText: "Premium, clean, no unrealistic results.",
  memoryInstructions: "Use calm, compliant beauty language.",
};

describe("buildGoogleDisplayPlan", () => {
  it("creates exactly 20 assets distributed across the requested Google Display dimensions", () => {
    const plan = buildGoogleDisplayPlan({
      client,
      brief: "Promote hydrafacial bookings with a limited May offer.",
      objective: "Lead generation",
      audience: "Women comparing premium skin clinics",
      offer: "Hydrafacial starting at 1999",
      landingPageUrl: "https://example.com/hydrafacial",
      tone: "Premium High CTR",
      complianceNotes: "No guaranteed skin results.",
      ideationRules: [],
    });

    expect(plan.creatives).toHaveLength(20);
    expect(plan.creatives.map((creative) => `${creative.width}x${creative.height}`)).toEqual(
      GOOGLE_DISPLAY_DIMENSIONS.flatMap((dimension) =>
        Array.from({ length: dimension.count }, () => `${dimension.width}x${dimension.height}`),
      ),
    );
  });

  it("uses distinct creative angles, concise copy, and Google-safe CTA language", () => {
    const plan = buildGoogleDisplayPlan({
      client,
      brief: "Generate ads for laser hair reduction consultations.",
      objective: "Conversions",
      audience: "Warm retargeting visitors who checked pricing",
      offer: "Consultation booking open this week",
      landingPageUrl: "https://example.com/laser",
      tone: "Premium",
      complianceNotes: "Avoid medical guarantees and before-after claims.",
      ideationRules: [],
    });

    const angles = new Set(plan.creatives.map((creative) => creative.angle));
    expect(angles.size).toBeGreaterThanOrEqual(12);
    expect(plan.creatives.every((creative) => creative.headline.length <= 30)).toBe(true);
    expect(plan.creatives.every((creative) => creative.description.length <= 80)).toBe(true);
    expect(plan.creatives.every((creative) => !/click here|you won'?t believe|guaranteed/i.test(creative.cta))).toBe(true);
    expect(plan.responsiveAssets.shortHeadlines).toHaveLength(5);
    expect(plan.responsiveAssets.longHeadlines).toHaveLength(5);
    expect(plan.responsiveAssets.descriptions).toHaveLength(5);
  });
});

describe("validateGoogleDisplayPlan", () => {
  it("rejects invented brand colors, fonts, contact details, duplicate angles, and unsupported claims", () => {
    const plan = buildGoogleDisplayPlan({
      client,
      brief: "Promote premium clinic appointments.",
      objective: "Lead generation",
      audience: "Local beauty prospects",
      offer: "Consultation slots available",
      landingPageUrl: "https://example.com",
      tone: "Premium",
      complianceNotes: "No guaranteed outcomes.",
      ideationRules: [],
    });

    const invalid = {
      ...plan,
      strategy: {
        ...plan.strategy,
        brandAssetsUsed: {
          colors: ["#FF0000"],
          fonts: ["Comic Sans"],
          phoneNumbers: ["9999999999"],
          locations: ["Invented City"],
        },
      },
      creatives: plan.creatives.map((creative, index) => ({
        ...creative,
        angle: index < 2 ? "Trust" : creative.angle,
        headline: index === 0 ? "Guaranteed Perfect Skin" : creative.headline,
      })),
    };

    expect(validateGoogleDisplayPlan(invalid, { client, sourceText: "Promote premium clinic appointments." })).toEqual(
      expect.arrayContaining([
        "Planner invented brand color: #FF0000",
        "Planner invented brand font: Comic Sans",
        "Planner invented phone number: 9999999999",
        "Planner invented location: Invented City",
        "Duplicate adjacent creative angle: Trust",
        "Creative 1 contains compliance-violating claims matching pattern: \\bguaranteed\\b",
        "Creative 1 contains compliance-violating claims matching pattern: \\bperfect skin\\b",
      ]),
    );
  });
});
