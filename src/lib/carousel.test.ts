import { describe, expect, it } from "vitest";
import { buildCarouselPrompt, validateCarouselPlan, type CarouselPlan } from "./carousel";

const mockClient = {
  id: "c-1",
  name: "Pure Bloom",
  industry: "Organic Skincare",
  brandColors: ["#1B4332", "#40916C", "#D8F3DC"],
  fonts: ["Montserrat", "Lora"],
  guidelinesText: "Eco-friendly, scientific yet warm tone, no false promises.",
  memoryInstructions: "Focus on clean ingredients and dermatologist approval.",
};

describe("AI Carousel Generator Library", () => {
  it("generates system and user prompts with brand locks and intelligence rules", () => {
    const prompts = buildCarouselPrompt({
      client: mockClient,
      platform: "Instagram",
      slideCount: 5,
      topic: "3 mistakes you make with sunscreen",
      contentType: "Educational/How-to",
      toneStyle: "Premium/Luxury",
    });

    expect(prompts.system).toContain("Senior Graphic Designer");
    expect(prompts.system).toContain("Brand Consistency");
    expect(prompts.user).toContain("Pure Bloom");
    expect(prompts.user).toContain("Organic Skincare");
    expect(prompts.user).toContain("Montserrat");
    expect(prompts.user).toContain("allowed colors");
    expect(prompts.user).toContain("3 mistakes you make with sunscreen");
    expect(prompts.user).toContain("5 slides");
  });

  it("passes validation when all rules are respected", () => {
    const validPlan: CarouselPlan = {
      strategy: {
        summary: "Sunscreen education campaign with premium aesthetic.",
        hookStyleUsed: "“The biggest mistake…”",
        psychologyUsed: "Pattern interrupt and cost of inaction.",
        brandAssetsUsed: {
          colors: ["#1B4332", "#40916C"],
          fonts: ["Montserrat", "Lora"],
          phoneNumbers: [],
          locations: [],
        },
      },
      slides: [
        {
          sortOrder: 1,
          slideTitle: "The biggest mistake...",
          mainCopy: "Skipping sunscreen on cloudy days. Comment below to get our dermatologist guide.",
          designInstructions: "Use deep emerald green background with stark contrast.",
          visualComposition: "Centred text, minimal elements",
          typographyDirection: "Montserrat bold titles",
          colorUsage: "Primary #1B4332 background",
          iconSuggestions: "Sun icon crossed out",
          imagePrompt: "Premium photorealistic cloudy sky with subtle light rays",
          transitionIdea: "Open loop: what clouds actually do to UV rays",
        },
      ],
    };

    const errors = validateCarouselPlan(validPlan, {
      client: mockClient,
      toneStyle: "Premium/Luxury",
      slideCount: 1,
    });

    expect(errors).toEqual([]);
  });

  it("rejects invented brand colors, fonts, tone compliance issues, and invalid slide count", () => {
    const invalidPlan: CarouselPlan = {
      strategy: {
        summary: "Sunscreen education campaign.",
        hookStyleUsed: "“The biggest mistake…”",
        psychologyUsed: "Pattern interrupt.",
        brandAssetsUsed: {
          colors: ["#FF0000"], // Invented
          fonts: ["Arial"], // Invented
          phoneNumbers: [],
          locations: [],
        },
      },
      slides: [
        {
          sortOrder: 1,
          slideTitle: "Stop scrolling!",
          mainCopy: "This sunscreen guarantees perfect skin in 1 second! 100% results!", // Violates compliance
          designInstructions: "Use red buttons",
          visualComposition: "Centred text",
          typographyDirection: "Arial font",
          colorUsage: "Red",
          iconSuggestions: "Alert icon",
          imagePrompt: "Sun screen bottle",
          transitionIdea: "Next slide",
        },
      ],
    };

    const errors = validateCarouselPlan(invalidPlan, {
      client: mockClient,
      toneStyle: "Premium/Luxury",
      slideCount: 2, // Expected 2, got 1
    });

    expect(errors).toContain("AI planner returned 1 slides, expected 2.");
    expect(errors).toContain("Planner invented brand color: #FF0000");
    expect(errors).toContain("Planner invented brand font: Arial");
    expect(errors.join(" ")).toContain("compliance-violating claims");
  });
});
