import { describe, expect, it } from "vitest";
import { buildOrganicCampaignPromptInput } from "./organic-generation";

describe("buildOrganicCampaignPromptInput", () => {
  it("builds organic image prompts that avoid ad creative behavior", () => {
    const promptInput = buildOrganicCampaignPromptInput({
      creative: {
        id: "row-1",
        purpose: "Instagram Organic Post",
        dimension: "4:5",
        funnelStage: "Community",
        platform: "Instagram",
        hookAngle: "POV relatable skincare anxiety",
        offerBucket: "relatable/meme",
        treatmentName: null,
        priceText: null,
        originalPriceText: null,
        discountText: null,
        visualDirection: "UGC-style mirror selfie reaction meme",
        headline: "POV: your skin has its own mood calendar",
        subheadline: "",
        cta: "",
        offer: "",
        caption: "Make people feel seen, then invite comments.",
        primaryText: "Organic mode: entertain before selling.",
        organicMeta: {
          dayNumber: 1,
          contentType: "relatable/meme",
          contentTheme: "Skincare mood swings",
          contentObjective: "Make the audience feel seen",
          emotionalTrigger: "relief through relatability",
          hook: "POV: your skin has its own mood calendar",
          captionDirection: "Creator-style caption with a tiny confession",
          memeReferenceFormat: "POV reaction meme",
          audiencePsychologyAngle: "Shared frustration creates trust",
          engagementGoal: "comments and shares",
          visualDirection: "UGC-style mirror selfie reaction meme",
          imageGenerationPrompt: "creator-native reaction meme, screenshot energy, casual realism",
          formatRecommendation: "reel",
          trendRelevance: "POV formats stay familiar without forcing a trend",
          viralProbabilityReasoning: "Relatable identity content travels in DMs",
          bestPostingTiming: "8:30 PM local time",
          communityInteractionAngle: "Ask followers to name the mood",
          commentBaitStrategy: "Wrong answers only",
          saveShareTrigger: "Send to the friend whose skin has plot twists",
          culturalRelevanceLayer: "Internet-native self-aware beauty humor",
        },
        campaign: {
          id: "campaign-1",
          objective: "Community growth",
          tone: "Internet-native",
          calendarMode: "organic",
          client: {
            id: "client-1",
            name: "Glow Skin",
            industry: "Cosmetology Clinic",
            logoUrl: "/logo.png",
            brandColors: ["#0F5F3A", "#FFFFFF"],
            fonts: ["Inter"],
            guidelinesText: "Premium but human.",
            memoryInstructions: "Never sound pushy.",
          },
        },
      },
      ideationRules: [{ category: "ORGANIC_POSTING", instruction: "Use creator-native language.", required: true, appliesTo: "ORGANIC" }],
      learningInsights: [],
      platformRules: ["Use Instagram-safe framing."],
    });

    expect(promptInput.purpose).toBe("Instagram Organic Post");
    expect(promptInput.campaignObjective).toContain("community growth");
    expect(promptInput.primaryPainPoint).toContain("feel seen");
    expect(promptInput.proofTrustElement).toContain("cultural fluency");
    expect(promptInput.visualStyle).toContain("creator-native");
    expect(promptInput.compositionStyle).toContain("UGC");
    expect(promptInput.logoPlacement).toContain("subtle");
    expect(promptInput.ctaPlacement).toContain("No hard CTA");
    expect(promptInput.extraInstructions).toContain("This is ORGANIC SOCIAL MEDIA INTELLIGENCE");
    expect(promptInput.extraInstructions).toContain("Avoid stock-photo look");
    expect(promptInput.extraInstructions).toContain("Never create poster-style promotional creatives");
  });
});
