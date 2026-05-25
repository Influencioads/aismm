import { describe, expect, it } from "vitest";
import { buildCreativePrompt } from "./creative";
import { validateAiCampaignPlan } from "./ai-campaign-planner";
import { validateAiOrganicCalendarPlan } from "./ai-organic-calendar-planner";
import { validateGoogleDisplayPlan, buildGoogleDisplayPlan } from "./google-display";
import { buildCampaignPlan } from "./campaign";
import { buildOrganicContentCalendar } from "./organic-content-calendar";

const mockClient = {
  name: "Royal Glow MedSpa",
  industry: "Luxury Aesthetics",
  brandColors: ["Gold", "Emerald Green", "White"],
  fonts: ["Playfair Display", "Montserrat"],
  guidelinesText: "Maintain an extremely premium aesthetic. Never sound cheap.",
  memoryInstructions: "Focus on serene, high-end skincare visuals.",
  logoUrl: "/logo.png",
};

describe("Brand Consistency & Identity Protection Engine", () => {
  describe("Creative prompt construction", () => {
    it("injects BRAND_CONSISTENCY_POLICY and brand kit colors/fonts", () => {
      const prompt = buildCreativePrompt({
        client: mockClient,
        purpose: "Meta Ad",
        dimension: "1:1",
        tone: "Premium Luxury",
        headline: "Experience Serene Luxury",
        subheadline: "Tailored treatments for glowing skin.",
        cta: "Book Consult",
        offer: "Serene Facial",
      });

      expect(prompt).toContain("Brand Consistency & Identity Protection Engine");
      expect(prompt).toContain("STRICT COLOR PROTECTION");
      expect(prompt).toContain("FONT PROTECTION ENGINE");
      expect(prompt).toContain("Gold, Emerald Green, White");
      expect(prompt).toContain("Playfair Display, Montserrat");
      expect(prompt).toContain("Avoid off-brand colors");
    });
  });

  describe("Campaign Planner validation", () => {
    const fallback = buildCampaignPlan({
      clientName: mockClient.name,
      clientIndustry: mockClient.industry,
      prompt: "Create a 5 ad campaign for Royal Glow MedSpa",
      totalCreatives: 5,
      startDate: "2026-06-01",
      objective: "Bookings",
      platforms: ["Instagram"],
      dimensions: ["1:1"],
      tone: "Premium Luxury",
    });

    it("rejects invented brand colors and fonts", () => {
      const plan = {
        strategy: {
          summary: "Premium aesthetics campaign.",
          sharedVisualStyle: "Clean layouts with silver and gold highlights.",
          brandAssetsUsed: {
            colors: ["Silver", "Gold"], // Silver is not in brandColors
            fonts: ["Cinzel"], // Cinzel is not in fonts
            phoneNumbers: [],
            locations: [],
          },
          offerBuckets: fallback.strategy.offerBuckets,
          oneOfferRule: fallback.strategy.oneOfferRule,
          audienceSegments: [],
          funnelMix: [],
          ctaStrategy: "Book now",
          complianceGuardrails: [],
          ideationApplied: [],
          warnings: [],
        },
        creatives: fallback.creatives,
      };

      const errors = validateAiCampaignPlan(plan, {
        client: mockClient,
        sourceText: "Create a campaign",
        tone: "Premium Luxury",
        fallback,
      });

      expect(errors.join(" ")).toContain("invented brand color: Silver");
      expect(errors.join(" ")).toContain("invented brand font: Cinzel");
    });

    it("rejects cheap copy for a luxury/premium tone", () => {
      const plan = {
        strategy: {
          summary: "Get an insane deal at Royal Glow MedSpa today.",
          brandAssetsUsed: {
            colors: ["Gold"],
            fonts: ["Montserrat"],
            phoneNumbers: [],
            locations: [],
          },
          offerBuckets: fallback.strategy.offerBuckets,
          oneOfferRule: fallback.strategy.oneOfferRule,
          audienceSegments: [],
          funnelMix: [],
          ctaStrategy: "Book now",
          complianceGuardrails: [],
          ideationApplied: [],
          warnings: [],
        },
        creatives: fallback.creatives.map((c) => ({
          ...c,
          headline: "Cheap skincare deals!",
        })),
      };

      const errors = validateAiCampaignPlan(plan, {
        client: mockClient,
        sourceText: "Create a campaign",
        tone: "Premium Luxury",
        fallback,
      });

      expect(errors.join(" ")).toContain("off-brand low-end wording");
    });

    it("rejects compliance-violating claims in campaign creatives", () => {
      const plan = {
        strategy: {
          summary: "A valid premium campaign.",
          brandAssetsUsed: {
            colors: ["Gold"],
            fonts: ["Montserrat"],
            phoneNumbers: [],
            locations: [],
          },
          offerBuckets: fallback.strategy.offerBuckets,
          oneOfferRule: fallback.strategy.oneOfferRule,
          audienceSegments: [],
          funnelMix: [],
          ctaStrategy: "Book now",
          complianceGuardrails: [],
          ideationApplied: [],
          warnings: [],
        },
        creatives: fallback.creatives.map((c, idx) => ({
          ...c,
          headline: idx === 0 ? "Guaranteed 100% cure for acne!" : c.headline,
        })),
      };

      const errors = validateAiCampaignPlan(plan, {
        client: mockClient,
        sourceText: "Create a campaign",
        tone: "Premium Luxury",
        fallback,
      });

      expect(errors.join(" ")).toContain("compliance-violating claims");
    });
  });

  describe("Organic Planner validation", () => {
    const fallback = buildOrganicContentCalendar({
      clientName: mockClient.name,
      clientIndustry: mockClient.industry,
      prompt: "Create an organic calendar",
      totalCreatives: 5,
      startDate: "2026-06-01",
      objective: "Community Growth",
      platforms: ["Instagram"],
      dimensions: ["1:1"],
      tone: "Premium Luxury",
    });

    it("rejects invented brand colors and cheap wording in organic plans", () => {
      const plan = {
        strategy: {
          summary: "A budget-friendly luxury calendar.",
          sharedVisualStyle: "Aesthetics containing neon purple highlights.",
          brandAssetsUsed: {
            colors: ["neon purple"],
            fonts: ["Inter"],
            phoneNumbers: [],
            locations: [],
          },
          audienceSegments: [],
          complianceGuardrails: [],
          warnings: [],
          researchSummary: [],
          trendSignals: [],
          audiencePsychology: [],
          organicGrowthStrategy: [],
          viralityGuardrails: [],
          funnelMix: [],
          ctaStrategy: "",
          ideationApplied: [],
          activatedLayers: [],
          contentMix: fallback.strategy.contentMix,
          offerBuckets: fallback.strategy.offerBuckets,
        },
        creatives: fallback.creatives,
      };

      const errors = validateAiOrganicCalendarPlan(plan, fallback, {
        client: mockClient,
        sourceText: "Create an organic calendar",
        tone: "Premium Luxury",
      });

      expect(errors.join(" ")).toContain("invented brand color: neon purple");
      expect(errors.join(" ")).toContain("off-brand low-end wording");
    });

    it("rejects compliance-violating claims in organic creatives", () => {
      const plan = {
        strategy: {
          summary: "Organic skincare calendar.",
          brandAssetsUsed: {
            colors: ["Gold"],
            fonts: ["Inter"],
            phoneNumbers: [],
            locations: [],
          },
          audienceSegments: [],
          complianceGuardrails: [],
          warnings: [],
          researchSummary: [],
          trendSignals: [],
          audiencePsychology: [],
          organicGrowthStrategy: [],
          viralityGuardrails: [],
          funnelMix: [],
          ctaStrategy: "",
          ideationApplied: [],
          activatedLayers: [],
          contentMix: fallback.strategy.contentMix,
          offerBuckets: fallback.strategy.offerBuckets,
        },
        creatives: fallback.creatives.map((c, idx) => ({
          ...c,
          primaryText: idx === 0 ? "Get perfect skin guaranteed." : c.primaryText,
        })),
      };

      const errors = validateAiOrganicCalendarPlan(plan, fallback, {
        client: mockClient,
        sourceText: "Create an organic calendar",
        tone: "Premium Luxury",
      });

      expect(errors.join(" ")).toContain("compliance-violating claims");
    });
  });

  describe("Google Display validation", () => {
    it("rejects low-end cheap copy in GDN when luxury tone is active", () => {
      const plan = buildGoogleDisplayPlan({
        client: mockClient,
        brief: "Premium skin therapies",
        objective: "Bookings",
        audience: "High net worth individuals",
        offer: "serene facial therapy starting at Rs. 5000",
        landingPageUrl: "https://royalglow.com",
        tone: "Premium Luxury",
      });

      // Force a cheap word into the plan
      plan.creatives[0].headline = "Dirt cheap skin facial";

      const errors = validateGoogleDisplayPlan(plan, {
        client: mockClient,
        sourceText: "Premium skin therapies",
        tone: "Premium Luxury",
      });

      expect(errors.join(" ")).toContain("off-brand low-end wording");
    });
  });
});
