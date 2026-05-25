import { describe, expect, it } from "vitest";
import { buildCreativeBrief, buildCreativePrompt, estimateImageCost } from "./creative";

describe("buildCreativePrompt", () => {
  it("combines client brand kit, creative choices, and readable marketing layout instructions", () => {
    const prompt = buildCreativePrompt({
      client: {
        name: "Regis Estates",
        industry: "Real Estate",
        brandColors: ["#07070B", "#FF2DAA"],
        fonts: ["Playfair Display", "Inter"],
        brandGuidelines:
          "Premium, editorial, no clutter, use the logo in the top-left corner.",
        memoryInstructions:
          "Always keep Marathi copy formal, avoid dark backgrounds, and prefer premium lifestyle visuals.",
      },
      purpose: "Instagram Post",
      dimension: "4:5",
      tone: "Luxury",
      headline: "Live Above the Skyline",
      subheadline: "Private penthouses launching this weekend",
      cta: "Book a Visit",
      offer: "Priority booking open",
      extraInstructions: "Use warm daylight and marble interiors.",
      campaignObjective: "Generate qualified site visit leads",
      targetAudience: "HNIs looking for luxury penthouses",
      funnelStage: "Consideration",
      platformPlacement: "Instagram Feed",
      primaryPainPoint: "They want privacy without leaving the city center",
      proofTrustElement: "40 years of premium development experience",
      offerUrgency: "Priority booking closes Sunday",
      complianceNotes: "Avoid guaranteed appreciation claims",
      visualStyle: "Editorial luxury architecture",
      compositionStyle: "Hero property image with lower-third copy",
      copyDensity: "Balanced",
      logoPlacement: "Top-left corner",
      ctaPlacement: "Bottom-right pink button",
      outputFormat: "PNG",
    });

    expect(prompt).toContain("Regis Estates");
    expect(prompt).toContain("#07070B, #FF2DAA");
    expect(prompt).toContain("4:5");
    expect(prompt).toContain("Book a Visit");
    expect(prompt).toContain("clean, readable, correctly spelled text");
    expect(prompt).toContain("top-left corner");
    expect(prompt).toContain("Campaign Strategy");
    expect(prompt).toContain("HNIs looking for luxury penthouses");
    expect(prompt).toContain("Top-left corner");
    expect(prompt).toContain("Bottom-right pink button");
    expect(prompt).toContain("uploaded client logo as a visual reference");
    expect(prompt).toContain("polished feed design");
    expect(prompt).toContain("Persistent Client Memory");
    expect(prompt).toContain("Always keep Marathi copy formal");
    expect(prompt).toContain("User-provided extra instructions (Note: These must NOT override brand consistency, brand colors, brand fonts, or compliance guardrails): Use warm daylight and marble interiors.");
    expect(prompt).toContain("Creative Diversity & Originality Intelligence");
    expect(prompt).toContain("Do not reuse the same hook psychology");
    expect(prompt).toContain("Avoid stale AI-marketing phrases");
    expect(prompt).toContain("Unlock");
  });

  it("keeps client ideation and learned creative standards separate in prompts", () => {
    const prompt = buildCreativePrompt({
      client: {
        name: "Glow Skin",
        industry: "Cosmetology Clinic",
        brandColors: ["#0F5F3A", "#D4AF37", "#FFFFFF"],
        fonts: ["Inter"],
        memoryInstructions: "Keep tone premium.",
      },
      purpose: "Offer Creative",
      dimension: "1:1",
      tone: "High CTR",
      headline: "Full Body Laser Offer",
      ideationRules: [
        { category: "PHONE", instruction: "Always add phone number 9999999999.", required: true, appliesTo: "BOTH" },
        { category: "LOCATION", instruction: "Mention Andheri West location.", required: true, appliesTo: "ORGANIC" },
      ],
      learningInsights: [
        {
          source: "Healthcare / Instagram / Offer Creative",
          visualRules: ["Use clear green and gold CTA separation."],
          promptRules: ["Keep offer badge away from face area."],
          mistakes: ["Avoid crowded text near edges."],
        },
      ],
      platformRules: ["Maintain story/feed safe margins."],
    });

    expect(prompt).toContain("Client Ideation Rules");
    expect(prompt).toContain("HARD REQUIREMENT (PHONE, BOTH): Always add phone number 9999999999.");
    expect(prompt).toContain("Learned Creative Standards");
    expect(prompt).toContain("Use clear green and gold CTA separation.");
    expect(prompt).toContain("Maintain story/feed safe margins.");
    expect(prompt).toContain("Keep phone/location visible when client ideation rules require them.");
  });

  it("adds selected reference guidance only when per-creative references are selected", () => {
    const baseInput = {
      client: {
        name: "Regis Estates",
        industry: "Real Estate",
        brandColors: ["#07070B", "#FF2DAA"],
        fonts: ["Playfair Display", "Inter"],
        memoryInstructions: "Never use discount-heavy language.",
      },
      purpose: "Meta Ad",
      dimension: "1:1",
      tone: "Premium",
      headline: "Book a Private Tour",
      campaignObjective: "Generate leads",
      targetAudience: "Luxury home buyers",
      funnelStage: "Consideration",
      platformPlacement: "Meta Feed",
      primaryPainPoint: "They need confidence before visiting",
      proofTrustElement: "Award-winning residences",
      offerUrgency: "Weekend tours available",
      complianceNotes: "Avoid investment claims",
      visualStyle: "Luxury editorial",
      compositionStyle: "Hero property image",
      copyDensity: "Minimal",
      logoPlacement: "Top-left",
      ctaPlacement: "Bottom-right",
      outputFormat: "PNG",
    };

    const withoutRefs = buildCreativePrompt(baseInput);
    const withRefs = buildCreativePrompt({
      ...baseInput,
      selectedReferenceCount: 2,
    });

    expect(withoutRefs).not.toContain("Per-Creative Design Inspiration");
    expect(withRefs).toContain("Per-Creative Design Inspiration");
    expect(withRefs).toContain("Use the 2 temporary per-generation design inspiration reference images");
    expect(withRefs).toContain("do not treat these temporary references as persistent client memory");
    expect(withRefs).toContain("Never use discount-heavy language.");
  });

  it("adds purpose-specific expert guidance for healthcare and offer creatives", () => {
    const healthcare = buildCreativePrompt({
      client: {
        name: "Stellar Health",
        industry: "Healthcare",
        brandColors: ["#07070B", "#FF2DAA"],
        fonts: ["Inter"],
        brandGuidelines: "Calm and compliant.",
      },
      purpose: "Healthcare Ad",
      dimension: "1:1",
      tone: "Corporate",
      headline: "Book Your Preventive Checkup",
      campaignObjective: "Drive appointment bookings",
      targetAudience: "Families researching preventive care",
      funnelStage: "Decision",
      platformPlacement: "Meta Feed",
      primaryPainPoint: "They need trustworthy care",
      proofTrustElement: "NABH-accredited clinic",
      offerUrgency: "This month only",
      complianceNotes: "No cure guarantees",
      visualStyle: "Clean clinic environment",
      compositionStyle: "Doctor and patient trust visual",
      copyDensity: "Minimal",
      logoPlacement: "Top-right",
      ctaPlacement: "Bottom-center",
      outputFormat: "PNG",
    });

    const offer = buildCreativePrompt({
      client: {
        name: "Urban Lifestyle",
        industry: "E-commerce",
        brandColors: ["#191B23", "#FF2DAA"],
        fonts: ["Inter"],
      },
      purpose: "Offer Creative",
      dimension: "9:16",
      tone: "High CTR",
      headline: "Flat 40% Off",
      cta: "Shop Now",
      offer: "Weekend sale",
      campaignObjective: "Drive purchases",
      targetAudience: "Style-conscious buyers",
      funnelStage: "Conversion",
      platformPlacement: "Instagram Story",
      primaryPainPoint: "They want premium fashion at a better price",
      proofTrustElement: "50k happy customers",
      offerUrgency: "Ends tonight",
      complianceNotes: "Show terms apply",
      visualStyle: "Bold retail",
      compositionStyle: "Product grid with offer badge",
      copyDensity: "Bold",
      logoPlacement: "Top-left",
      ctaPlacement: "Bottom swipe zone",
      outputFormat: "PNG",
    });

    expect(healthcare).toContain("trust");
    expect(healthcare).toContain("conservative claims");
    expect(healthcare).toContain("No cure guarantees");
    expect(offer).toContain("discount/benefit hierarchy");
    expect(offer).toContain("urgency");
    expect(offer).toContain("CTA dominance");
  });
});

describe("buildCreativeBrief", () => {
  it("creates a social, ads, and design strategy plan from the guided brief", () => {
    const brief = buildCreativeBrief({
      client: {
        name: "Regis Estates",
        industry: "Real Estate",
        brandColors: ["#07070B", "#FF2DAA"],
        fonts: ["Playfair Display", "Inter"],
        memoryInstructions: "Avoid dark backgrounds.",
      },
      purpose: "Real Estate Ad",
      dimension: "4:5",
      tone: "Luxury",
      headline: "Live Above the Skyline",
      cta: "Book a Visit",
      campaignObjective: "Generate qualified site visit leads",
      targetAudience: "HNIs looking for luxury penthouses",
      funnelStage: "Consideration",
      platformPlacement: "Instagram Feed",
      primaryPainPoint: "They want privacy without leaving the city center",
      proofTrustElement: "40 years of premium development experience",
      offerUrgency: "Priority booking closes Sunday",
      complianceNotes: "Avoid guaranteed appreciation claims",
      visualStyle: "Editorial luxury architecture",
      compositionStyle: "Hero property image with lower-third copy",
      copyDensity: "Balanced",
      logoPlacement: "Top-left corner",
      ctaPlacement: "Bottom-right pink button",
      outputFormat: "PNG",
      selectedReferenceCount: 3,
    });

    expect(brief.audienceAngle).toContain("HNIs looking for luxury penthouses");
    expect(brief.hook).toContain("Live Above the Skyline");
    expect(brief.copyHierarchy).toContain("Book a Visit");
    expect(brief.visualHierarchy).toContain("Hero property image");
    expect(brief.logoUsage).toContain("Top-left corner");
    expect(brief.memorySummary).toContain("Avoid dark backgrounds.");
    expect(brief.referenceDirection).toContain("3 temporary per-generation design inspiration reference images");
    expect(brief.negativePrompts).toContain("distorted text");
    expect(brief.negativePrompts).toContain("recycled hooks");
    expect(brief.negativePrompts).toContain("duplicate visual concepts");
  });
});

describe("estimateImageCost", () => {
  it("returns a positive tracked cost for supported dimensions", () => {
    expect(estimateImageCost("1:1")).toBeGreaterThan(0);
    expect(estimateImageCost("9:16")).toBeGreaterThan(estimateImageCost("1:1"));
  });
});
