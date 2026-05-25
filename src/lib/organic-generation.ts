import type { CreativePromptInput } from "./creative";
import { CREATIVE_ORIGINALITY_POLICY } from "./creative-originality";
import type { OrganicCalendarMeta, PlannedOrganicCreative } from "./organic-content-calendar";

type OrganicPromptCreative = Partial<PlannedOrganicCreative> & {
  purpose: string;
  dimension: string;
  funnelStage: string;
  platform: string;
  headline: string;
  subheadline?: string | null;
  cta?: string | null;
  offer?: string | null;
  organicMeta: OrganicCalendarMeta;
};

type OrganicGenerationInput = {
  creative: OrganicPromptCreative & {
    id?: string;
    campaign: {
      id: string;
      objective: string;
      tone: string;
      calendarMode?: string | null;
      client: {
        id: string;
        name: string;
        industry: string;
        logoUrl: string | null;
        brandColors: string[];
        fonts: string[];
        guidelinesText: string | null;
        memoryInstructions: string | null;
      };
    };
  };
  ideationRules?: CreativePromptInput["ideationRules"];
  learningInsights?: CreativePromptInput["learningInsights"];
  platformRules?: string[];
};

export function buildOrganicCampaignPromptInput(input: OrganicGenerationInput): CreativePromptInput {
  const { creative } = input;
  const meta = creative.organicMeta;
  const client = creative.campaign.client;

  return {
    client: {
      name: client.name,
      industry: client.industry,
      brandColors: client.brandColors,
      fonts: client.fonts,
      brandGuidelines: client.guidelinesText,
      memoryInstructions: client.memoryInstructions,
      logoUrl: client.logoUrl,
    },
    purpose: creative.purpose,
    dimension: creative.dimension,
    tone: creative.campaign.tone,
    headline: creative.headline,
    subheadline: creative.subheadline,
    cta: creative.cta,
    offer: creative.offer,
    campaignObjective: `${creative.campaign.objective.toLowerCase()} through organic community growth, not direct-response ad behavior.`,
    targetAudience: `${client.industry} audience that wants useful, culturally fluent content from ${client.name}.`,
    funnelStage: creative.funnelStage,
    platformPlacement: creative.platform,
    primaryPainPoint: `They want to feel seen, learn something useful, or join a conversation without being sold to. Use this psychology angle: ${meta.audiencePsychologyAngle}.`,
    proofTrustElement: "Use cultural fluency, helpful specificity, and creator-native restraint as trust signals.",
    offerUrgency: "No urgency language; organic posts should feel low-pressure.",
    complianceNotes: "Avoid guaranteed medical/body results, manipulative urgency, and ad-like claims.",
    visualStyle: `creator-native ${meta.contentType} visual with ${meta.culturalRelevanceLayer}`,
    compositionStyle: `${meta.visualDirection}. Use UGC, editorial, meme, or platform-native framing instead of polished ad poster composition.`,
    copyDensity: "Light",
    logoPlacement: "Use logo only if it feels subtle, native, and not like an ad lockup.",
    ctaPlacement: "No hard CTA button; use soft caption/community interaction instead.",
    outputFormat: "PNG",
    selectedReferenceCount: 0,
    ideationRules: input.ideationRules,
    learningInsights: input.learningInsights,
    platformRules: input.platformRules,
    extraInstructions: [
      "This is ORGANIC SOCIAL MEDIA INTELLIGENCE, not paid-ad generation.",
      "Avoid stock-photo look, polished sales banners, heavy logos, offer badges, discount framing, and forced CTA buttons.",
      "Never create poster-style promotional creatives.",
      `Organic content type: ${meta.contentType}.`,
      `Theme: ${meta.contentTheme}.`,
      `Hook: ${meta.hook}.`,
      `Caption direction: ${meta.captionDirection}.`,
      `Meme/reference format: ${meta.memeReferenceFormat}.`,
      `Engagement goal: ${meta.engagementGoal}.`,
      `Image generation direction: ${meta.imageGenerationPrompt}.`,
      CREATIVE_ORIGINALITY_POLICY,
    ].join(" "),
  };
}
