import { describe, expect, it } from "vitest";
import { buildCampaignPlan } from "./campaign";

const glowPrompt =
  "Generate 30 image ads for Glow Skin Company: 5 laser ads 3999/- full body laser flat 50% off, 5 hydrafacial + glow treatment 1999/- flat 50% off, 5 ads for weight loss 3499/- flat 50% off upto 5 kg, 5 ads for panchakarma starts from per session 1999/- flat 50% off";

describe("buildCampaignPlan", () => {
  it("splits line-based Glow Skin treatment offers and allocates each offer separately", () => {
    const prompt = `
Create a luxury premium skincare clinic Instagram ad campaign for Glow Skin Cosmetology Clinic in a consistent elegant brand style. Use soft pastel blue, ivory white, and rich gold accents with cinematic lighting, realistic Indian female models, and a high-end dermatology aesthetic.

Generate multiple square Instagram post variations (1:1 ratio) for these treatments while maintaining the same luxury visual identity:

each offer 2 creatives

Stretch Mark Reduction — Starting from ₹2,999 (original ₹5,999)
Underarm Brightening — Starting from ₹1,999 (original ₹3,999)
Full Body Laser Hair Removal — 7 Sessions ₹44,000
Double Chin Contouring — Starting from ₹2,999 (original ₹5,999)
Acne & Blemish Treatment — Starting from ₹2,999 (original ₹5,999)
Carbon Laser Facial — Starting from ₹2,999 (original ₹5,999)
Dark Circle Treatment — Starting from ₹2,999 (original ₹5,999)
Eyebrow Microblading — Starting from ₹14,999 (original ₹29,999)

For every design include an Elegant 50% OFF gold badge and Book Your Consultation CTA.
`;

    const plan = buildCampaignPlan({
      clientName: "Glow Skin Cosmetology Clinic",
      clientIndustry: "Cosmetology Clinic",
      prompt,
      totalCreatives: 30,
      startDate: "2026-06-01",
      objective: "booking leads",
      platforms: ["Meta", "Instagram", "Facebook", "Story"],
      dimensions: ["1:1", "4:5", "9:16"],
      tone: "Luxury",
    });

    expect(plan.creatives).toHaveLength(16);
    expect(plan.strategy.offerBuckets).toHaveLength(8);
    expect(plan.strategy.offerBuckets.every((bucket) => bucket.count === 2)).toBe(true);
    expect(plan.strategy.offerBuckets.map((bucket) => bucket.name)).toEqual([
      "Stretch Mark Reduction",
      "Underarm Brightening",
      "Full Body Laser Hair Removal",
      "Double Chin Contouring",
      "Acne & Blemish Treatment",
      "Carbon Laser Facial",
      "Dark Circle Treatment",
      "Eyebrow Microblading",
    ]);
    expect(plan.strategy.sharedVisualStyle).toContain("soft pastel blue");
    expect(plan.strategy.oneOfferRule).toContain("One creative");
    expect(new Set(plan.creatives.map((creative) => creative.platform))).toEqual(new Set(["Instagram"]));
    expect(new Set(plan.creatives.map((creative) => creative.dimension))).toEqual(new Set(["1:1"]));
    expect(plan.creatives[0]).toMatchObject({
      offerBucket: "Stretch Mark Reduction",
      treatmentName: "Stretch Mark Reduction",
      priceText: "Starting from ₹2,999",
      originalPriceText: "₹5,999",
      discountText: "50% OFF",
    });
    expect(plan.creatives[0].primaryText).toContain("promote only Stretch Mark Reduction");
    expect(plan.creatives[0].primaryText).not.toContain("Underarm Brightening");
  });

  it("honors explicit creative counts per offer without mixing offers", () => {
    const prompt = `
Create skincare ads.
Make 3 different ads per offer.
Stretch Mark Reduction - Starting from 2999 flat 50% off
Underarm Brightening - Starting from 1999 flat 50% off
`;

    const plan = buildCampaignPlan({
      clientName: "Glow Skin Cosmetology Clinic",
      clientIndustry: "Cosmetology Clinic",
      prompt,
      totalCreatives: 30,
      startDate: "2026-06-01",
      objective: "booking leads",
      platforms: ["Instagram"],
      dimensions: ["1:1"],
      tone: "Luxury",
    });

    expect(plan.creatives).toHaveLength(6);
    expect(plan.strategy.offerBuckets).toEqual([
      expect.objectContaining({ name: "Stretch Mark Reduction", count: 3 }),
      expect.objectContaining({ name: "Underarm Brightening", count: 3 }),
    ]);
    expect(plan.creatives.filter((creative) => creative.offerBucket === "Stretch Mark Reduction")).toHaveLength(3);
    expect(plan.creatives.filter((creative) => creative.offerBucket === "Underarm Brightening")).toHaveLength(3);
    expect(plan.creatives[0].primaryText).toContain("promote only Stretch Mark Reduction");
    expect(plan.creatives[0].primaryText).not.toContain("Underarm Brightening");
  });

  it("honors word-based creative counts per offer", () => {
    const prompt = `
Create luxury skincare ads.
each offer two creatives

Stretch Mark Reduction — Starting from ₹2,999 (original ₹5,999) - only for female
Underarm Brightening — Starting from ₹1,999 (original ₹3,999) - only for female
Full Body Laser Hair Removal — 7 Sessions ₹44,000 - only for female
Double Chin Contouring — Starting from ₹2,999 (original ₹5,999) - only for female
Acne & Blemish Treatment — Starting from ₹2,999 (original ₹5,999)
Carbon Laser Facial — Starting from ₹2,999 (original ₹5,999)
Dark Circle Treatment — Starting from ₹2,999 (original ₹5,999)
Eyebrow Microblading — Starting from ₹14,999 (original ₹29,999)
`;

    const plan = buildCampaignPlan({
      clientName: "Glow Skin Cosmetology Clinic",
      clientIndustry: "Cosmetology Clinic",
      prompt,
      totalCreatives: 16,
      startDate: "2026-06-01",
      objective: "booking leads",
      platforms: ["Instagram"],
      dimensions: ["1:1"],
      tone: "Luxury",
    });

    expect(plan.creatives).toHaveLength(16);
    expect(plan.strategy.offerBuckets).toHaveLength(8);
    expect(plan.strategy.offerBuckets.every((bucket) => bucket.count === 2)).toBe(true);
    expect(plan.creatives.filter((creative) => creative.offerBucket === "Stretch Mark Reduction")).toHaveLength(2);
    expect(plan.creatives.filter((creative) => creative.offerBucket === "Eyebrow Microblading")).toHaveLength(2);
  });

  it("uses one creative per offer when no per-offer count is requested", () => {
    const prompt = `
Create one offer per creative.
Stretch Mark Reduction - Starting from 2999 flat 50% off
Underarm Brightening - Starting from 1999 flat 50% off
`;

    const plan = buildCampaignPlan({
      clientName: "Glow Skin Cosmetology Clinic",
      clientIndustry: "Cosmetology Clinic",
      prompt,
      totalCreatives: 30,
      startDate: "2026-06-01",
      objective: "booking leads",
      platforms: ["Instagram"],
      dimensions: ["1:1"],
      tone: "Luxury",
    });

    expect(plan.creatives).toHaveLength(2);
    expect(plan.strategy.offerBuckets.map((bucket) => bucket.count)).toEqual([1, 1]);
  });

  it("parses offer buckets and fills a full monthly creative calendar", () => {
    const plan = buildCampaignPlan({
      clientName: "Glow Skin Company",
      clientIndustry: "Healthcare",
      prompt: glowPrompt,
      totalCreatives: 30,
      startDate: "2026-06-01",
      objective: "booking leads",
      platforms: ["Meta", "Instagram", "Facebook", "Story"],
      dimensions: ["1:1", "4:5", "9:16"],
      tone: "High CTR",
      complianceNotes: "Avoid guaranteed medical results.",
      ideationRules: [
        { category: "PHONE", instruction: "Always add phone number 9999999999.", required: true, appliesTo: "BOTH" },
        { category: "LOCATION", instruction: "Mention Andheri West.", required: true, appliesTo: "BOTH" },
      ],
    });

    expect(plan.creatives).toHaveLength(30);
    expect(plan.strategy.offerBuckets).toHaveLength(4);
    expect(plan.strategy.offerBuckets[0]).toMatchObject({ count: 5 });
    expect(plan.strategy.offerBuckets.map((bucket) => bucket.name).join(" ")).toContain("Laser");
    expect(plan.creatives.some((creative) => creative.offerBucket === "Brand Trust")).toBe(true);
    expect(plan.creatives[0].calendarDate).toBe("2026-06-01");
    expect(plan.creatives[29].calendarDate).toBe("2026-06-30");
    expect(plan.creatives.every((creative) => creative.headline && creative.caption && creative.primaryText)).toBe(true);
    expect(plan.strategy.complianceGuardrails.join(" ")).toContain("guaranteed medical");
    expect(plan.strategy.ideationApplied.join(" ")).toContain("Always add phone number");
    expect(plan.strategy.warnings.join(" ")).toContain("Required phone");
    expect(plan.creatives[0].caption).toContain("9999999999");
  });

  it("cycles platform, dimension, funnel, and hook angles for every planned creative", () => {
    const plan = buildCampaignPlan({
      clientName: "Glow Skin Company",
      clientIndustry: "Beauty Clinic",
      prompt: "10 ads for hydrafacial 1999 flat 50% off",
      totalCreatives: 10,
      startDate: "2026-06-01",
      objective: "sales",
      platforms: ["Meta", "Story"],
      dimensions: ["1:1", "9:16"],
      tone: "Premium",
    });

    expect(new Set(plan.creatives.map((creative) => creative.platform))).toEqual(new Set(["Meta", "Story"]));
    expect(new Set(plan.creatives.map((creative) => creative.dimension))).toEqual(new Set(["1:1", "9:16"]));
    expect(plan.creatives.map((creative) => creative.hookAngle)).toContain("Urgency/scarcity");
    expect(plan.creatives.map((creative) => creative.funnelStage)).toContain("Retargeting");
  });
});
