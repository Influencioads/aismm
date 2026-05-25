import { describe, expect, it } from "vitest";
import { buildCampaignPlan } from "./campaign";
import { buildAiPlannerMessages, parseAiPlannerContent, validateAiCampaignPlan } from "./ai-campaign-planner";

const baseClient = {
  name: "Glow Skin Cosmetology Clinic",
  industry: "Cosmetology Clinic",
  logoUrl: "/storage/clients/glow-logo.png",
  brandColors: ["Green", "Gold", "White"],
  fonts: ["Playfair Display", "Inter"],
  guidelinesText: "Use clean premium layouts only.",
  memoryInstructions: "Prefer elegant skincare visuals.",
};

const prompt = `
Create a premium Instagram campaign.
each offer 2 creatives
Stretch Mark Reduction — Starting from ₹2,999 (original ₹5,999)
Underarm Brightening — Starting from ₹1,999 (original ₹3,999)
`;

describe("AI campaign planner guardrails", () => {
  it("normalizes common AI JSON shape drift before validation", () => {
    const plan = parseAiPlannerContent(
      JSON.stringify({
        strategy: {
          summary: "A planned campaign.",
          offerBuckets: ["Laser offer", { name: "Hydrafacial", count: 2 }],
          sharedVisualStyle: { name: "Brand-safe style", description: "Use brand colors only." },
          brandAssetsUsed: {
            clientName: baseClient.name,
            logoUsed: true,
            colors: null,
            fonts: null,
            phoneNumbers: null,
            locations: null,
          },
          audienceSegments: [{ name: "Women 25-44", reason: "Interested in skincare" }],
          funnelMix: "Awareness and conversion",
          ctaStrategy: "Book now",
          complianceGuardrails: "Avoid guaranteed results",
          ideationApplied: "Use saved phone rule",
          warnings: null,
        },
        creatives: [
          {
            sortOrder: 1,
            calendarDate: "2026-06-01",
            offerBucket: "Laser offer",
            platform: "Instagram",
            purpose: "Healthcare ad",
            dimension: "1:1",
            funnelStage: "Awareness",
            hookAngle: "Offer",
            headline: "Laser offer",
          },
        ],
      }),
    );

    expect(plan.strategy.offerBuckets[0]).toMatchObject({ name: "Laser offer", count: 1, offer: "Laser offer" });
    expect(plan.strategy.offerBuckets[1]).toMatchObject({ name: "Hydrafacial", count: 2, offer: "Hydrafacial" });
    expect(plan.strategy.sharedVisualStyle).toBe("Brand-safe style: Use brand colors only.");
    expect(plan.strategy.brandAssetsUsed?.colors).toEqual([]);
    expect(plan.strategy.audienceSegments).toEqual(["Women 25-44: Interested in skincare"]);
    expect(plan.strategy.funnelMix).toEqual(["Awareness and conversion"]);
    expect(plan.strategy.complianceGuardrails).toEqual(["Avoid guaranteed results"]);
    expect(plan.strategy.ideationApplied).toEqual(["Use saved phone rule"]);
    expect(plan.strategy.warnings).toEqual([]);
    expect(plan.creatives[0].subheadline).toBe("");
  });

  it("repairs blank AI offer bucket names from the deterministic fallback plan", () => {
    const fallback = buildCampaignPlan({
      clientName: baseClient.name,
      clientIndustry: baseClient.industry,
      prompt,
      totalCreatives: 10,
      startDate: "2026-06-01",
      objective: "Bookings",
      platforms: ["Instagram"],
      dimensions: ["1:1"],
      tone: "Luxury",
    });

    const plan = parseAiPlannerContent(
      JSON.stringify({
        strategy: {
          summary: "A planned campaign.",
          offerBuckets: [
            { name: "", offer: "", count: 2 },
            { name: "", offer: "", count: 2 },
          ],
          sharedVisualStyle: "Brand-safe",
          audienceSegments: [],
          funnelMix: [],
          complianceGuardrails: [],
          ideationApplied: [],
          warnings: [],
        },
        creatives: [],
      }),
      fallback,
    );

    expect(plan.strategy.offerBuckets).toEqual(fallback.strategy.offerBuckets);
  });

  it("parses AI campaign planner content wrapped in markdown fences", () => {
    const rawContent = `\`\`\`json
    {
      "strategy": {
        "summary": "Fenced campaign.",
        "offerBuckets": [],
        "sharedVisualStyle": "Brand-safe",
        "audienceSegments": [],
        "funnelMix": [],
        "complianceGuardrails": [],
        "ideationApplied": [],
        "warnings": []
      },
      "creatives": []
    }
    \`\`\``;
    const plan = parseAiPlannerContent(rawContent);
    expect(plan.strategy.summary).toBe("Fenced campaign.");
  });

  it("builds planner messages with strict brand asset instructions", () => {
    const fallback = buildCampaignPlan({
      clientName: baseClient.name,
      clientIndustry: baseClient.industry,
      prompt,
      totalCreatives: 30,
      startDate: "2026-06-01",
      objective: "Bookings",
      platforms: ["Instagram"],
      dimensions: ["1:1"],
      tone: "Luxury",
      complianceNotes: "Avoid guaranteed medical claims.",
      ideationRules: [{ category: "PHONE", instruction: "Use phone 9876543210.", required: true, appliesTo: "BOTH" }],
    });

    const messages = buildAiPlannerMessages({
      client: baseClient,
      clientName: baseClient.name,
      clientIndustry: baseClient.industry,
      prompt,
      totalCreatives: 30,
      startDate: "2026-06-01",
      endDate: null,
      objective: "Bookings",
      platforms: ["Instagram"],
      dimensions: ["1:1"],
      tone: "Luxury",
      complianceNotes: "Avoid guaranteed medical claims.",
      ideationRules: [{ category: "PHONE", instruction: "Use phone 9876543210.", required: true, appliesTo: "BOTH" }],
      fallback,
    });

    const fullPrompt = messages.map((message) => message.content).join("\n");
    expect(fullPrompt).toContain("must not invent");
    expect(fullPrompt).toContain("Green, Gold, White");
    expect(fullPrompt).toContain("Playfair Display, Inter");
    expect(fullPrompt).toContain("Use phone 9876543210");
    expect(fullPrompt).toContain("one creative = one offer only");
    expect(fullPrompt).toContain("Creative Diversity & Originality Intelligence");
    expect(fullPrompt).toContain("Every creative row must use a different hook psychology");
    expect(fullPrompt).toContain("avoid cloned caption structures");
    expect(fullPrompt).toContain("Do not repeatedly use the same visual metaphor");
  });

  it("rejects invented brand colors, fonts, phone numbers, and mixed-offer rows", () => {
    const fallback = buildCampaignPlan({
      clientName: baseClient.name,
      clientIndustry: baseClient.industry,
      prompt,
      totalCreatives: 30,
      startDate: "2026-06-01",
      objective: "Bookings",
      platforms: ["Instagram"],
      dimensions: ["1:1"],
      tone: "Luxury",
    });

    const errors = validateAiCampaignPlan(
      {
        strategy: {
          summary: "A planned campaign.",
          sharedVisualStyle: "Premium skincare with purple neon accents.",
          brandAssetsUsed: {
            clientName: baseClient.name,
            logoUsed: true,
            colors: ["Purple", "Gold"],
            fonts: ["Cinzel"],
            phoneNumbers: ["9999999999"],
            locations: [],
          },
          offerBuckets: fallback.strategy.offerBuckets,
          oneOfferRule: "One creative = one offer only.",
          audienceSegments: [],
          funnelMix: [],
          ctaStrategy: "Book now",
          complianceGuardrails: [],
          ideationApplied: [],
          warnings: [],
        },
        creatives: fallback.creatives.map((creative, index) => ({
          ...creative,
          primaryText: index === 0 ? "Promote Stretch Mark Reduction and Underarm Brightening together." : creative.primaryText,
        })),
      },
      {
        client: baseClient,
        sourceText: prompt,
        fallback,
      },
    );

    expect(errors.join(" ")).toContain("invented brand color");
    expect(errors.join(" ")).toContain("invented brand font");
    expect(errors.join(" ")).toContain("invented phone");
    expect(errors.join(" ")).toContain("mentions another offer");
  });
});
