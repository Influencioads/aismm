import { describe, expect, it } from "vitest";
import { parseAiOrganicCalendarContent } from "./ai-organic-calendar-planner";
import { buildOrganicContentCalendar } from "./organic-content-calendar";

const baseClient = {
  name: "Glow Skin Cosmetology Clinic",
  industry: "Cosmetology Clinic",
  logoUrl: "/storage/clients/glow-logo.png",
  brandColors: ["Green", "Gold", "White"],
  fonts: ["Playfair Display", "Inter"],
  guidelinesText: "Use clean premium layouts only.",
  memoryInstructions: "Prefer elegant skincare visuals.",
};

const input = {
  clientName: baseClient.name,
  clientIndustry: baseClient.industry,
  prompt: "Build organic social content for a clinic.",
  totalCreatives: 1,
  startDate: "2026-06-01",
  objective: "Community growth",
  platforms: ["Instagram"],
  dimensions: ["1:1"],
  tone: "Internet-native",
};

describe("AI organic calendar planner parser", () => {
  it("parses AI organic content calendar wrapped in markdown fences", () => {
    const fallback = buildOrganicContentCalendar(input);
    const rawContent = `\`\`\`json
    {
      "strategy": {
        "summary": "Fenced organic campaign.",
        "sharedVisualStyle": "Brand-safe",
        "audienceSegments": [],
        "complianceGuardrails": [],
        "warnings": [],
        "researchSummary": [],
        "trendSignals": [],
        "audiencePsychology": [],
        "organicGrowthStrategy": [],
        "viralityGuardrails": []
      },
      "creatives": [
        {
          "sortOrder": 1,
          "calendarDate": "2026-06-01",
          "platform": "Instagram",
          "purpose": "Engagement",
          "dimension": "1:1",
          "headline": "Funny skincare reality",
          "subheadline": "Reality check",
          "caption": "Meme caption",
          "primaryText": "Organic mode: relatable content.",
          "visualDirection": "Meme style",
          "hookAngle": "Humor",
          "assetFormat": "single_image",
          "organicMeta": {
            "dayNumber": 1,
            "contentType": "relatable/meme",
            "contentTheme": "Skincare humor",
            "contentObjective": "Relatability",
            "emotionalTrigger": "Humor",
            "hook": "Reality vs expectations",
            "captionDirection": "Witty",
            "memeReferenceFormat": "Visual meme",
            "audiencePsychologyAngle": "Self-aware humor",
            "engagementGoal": "Shares",
            "visualDirection": "UGC photo",
            "imageGenerationPrompt": "skincare meme",
            "formatRecommendation": "Reel",
            "trendRelevance": "High",
            "viralProbabilityReasoning": "Relatable",
            "bestPostingTiming": "Evening",
            "communityInteractionAngle": "Ask a question",
            "commentBaitStrategy": "Comment down below",
            "saveShareTrigger": "Share with a friend",
            "culturalRelevanceLayer": "Skincare culture"
          }
        }
      ]
    }
    \`\`\``;
    const plan = parseAiOrganicCalendarContent(rawContent, fallback);
    expect(plan.strategy.summary).toBe("Fenced organic campaign.");
    expect(plan.creatives[0].headline).toBe("Funny skincare reality");
  });
});
