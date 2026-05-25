import { describe, expect, it } from "vitest";
import { buildOrganicContentCalendar, validateOrganicCalendar } from "./organic-content-calendar";

const input = {
  clientName: "Glow Skin Cosmetology Clinic",
  clientIndustry: "Cosmetology Clinic",
  prompt: "Build organic social content for a clinic that wants to feel relatable, meme-native, trustworthy, and useful without sounding like ads.",
  totalCreatives: 30,
  startDate: "2026-06-01",
  objective: "Community growth and trust",
  platforms: ["Instagram", "Threads", "X/Twitter", "LinkedIn", "Facebook", "Pinterest"],
  dimensions: ["1:1", "4:5", "9:16"],
  tone: "Internet-native",
  complianceNotes: "Avoid guaranteed medical results.",
  ideationRules: [
    { category: "ORGANIC_POSTING", instruction: "Make content feel creator-made and useful.", required: true, appliesTo: "ORGANIC" },
  ],
};

describe("buildOrganicContentCalendar", () => {
  it("creates a 30-row organic calendar with required social-native fields", () => {
    const plan = buildOrganicContentCalendar(input);

    expect(plan.creatives).toHaveLength(30);
    expect(plan.creatives[0].calendarDate).toBe("2026-06-01");
    expect(plan.creatives[29].calendarDate).toBe("2026-06-30");
    expect(plan.strategy.summary).toContain("Organic Content Calendar");
    expect(plan.strategy.activatedLayers).toEqual([
      "AI Strategy Layer",
      "Research Intelligence Layer",
      "Trend Detection Layer",
      "Audience Psychology Layer",
      "Organic Growth Layer",
      "Content Virality Prediction Layer",
      "Image Generation Layer",
      "Platform Adaptation Layer",
    ]);
    expect(plan.creatives[0].organicMeta).toMatchObject({
      dayNumber: 1,
      contentTheme: expect.any(String),
      emotionalTrigger: expect.any(String),
      memeReferenceFormat: expect.any(String),
      audiencePsychologyAngle: expect.any(String),
      imageGenerationPrompt: expect.stringContaining("creator-native"),
      viralProbabilityReasoning: expect.any(String),
      saveShareTrigger: expect.any(String),
      culturalRelevanceLayer: expect.any(String),
    });
    expect(plan.creatives.every((creative) => creative.primaryText.includes("Organic mode"))).toBe(true);
  });

  it("keeps the requested organic content mix balanced", () => {
    const plan = buildOrganicContentCalendar(input);
    const counts = plan.creatives.reduce<Record<string, number>>((totals, creative) => {
      const type = creative.organicMeta.contentType;
      return { ...totals, [type]: (totals[type] || 0) + 1 };
    }, {});

    expect(counts["relatable/meme"]).toBe(11);
    expect(counts["community engagement"]).toBe(6);
    expect(counts["educational/value"]).toBe(5);
    expect(counts["behind-the-scenes"]).toBe(3);
    expect(counts["trend/reactive"]).toBe(3);
    expect(counts["subtle product integration"]).toBe(2);
  });

  it("validates against ad-like organic calendar language", () => {
    const plan = buildOrganicContentCalendar(input);
    const invalid = {
      ...plan,
      creatives: [
        {
          ...plan.creatives[0],
          caption: "Book now before this limited offer ends. Buy today.",
          organicMeta: {
            ...plan.creatives[0].organicMeta,
            visualDirection: "Corporate sales banner with heavy logo and CTA button.",
          },
        },
      ],
    };

    expect(validateOrganicCalendar(plan)).toEqual([]);
    expect(validateOrganicCalendar(invalid)).toEqual([
      "Creative 1 uses ad-like language: book now",
      "Creative 1 uses ad-like language: limited offer",
      "Creative 1 uses ad-like language: buy today",
      "Creative 1 uses ad-like language: sales banner",
      "Creative 1 uses ad-like language: heavy logo",
      "Creative 1 uses ad-like language: CTA button",
    ]);
  });
});
