import fs from "node:fs";
import type { Prisma } from "@prisma/client";
import OpenAI from "openai";
import { toFile } from "openai/uploads";
import { prisma } from "./prisma";
import { saveBase64Image } from "./storage";
import { buildCreativeBrief, estimateImageCost, labelToEnum, openAiSizeForDimension } from "./creative";
import { getClientIdeationRules, getPlatformRules, getRelevantLearningInsights } from "./creative-context";
import { buildOrganicCampaignPromptInput } from "./organic-generation";
import { buildAdCopyPayload, generateGptImagePrompt, getGptModel } from "./ai-workflow";

type CampaignCreativeWithCampaign = {
  id: string;
  purpose: string;
  dimension: string;
  funnelStage: string;
  platform: string;
  hookAngle: string;
  offerBucket: string;
  treatmentName: string | null;
  priceText: string | null;
  originalPriceText: string | null;
  discountText: string | null;
  visualDirection: string | null;
  headline: string;
  subheadline: string | null;
  cta: string | null;
  offer: string | null;
  caption: string | null;
  primaryText: string | null;
  aiAdCopy?: Prisma.JsonValue | null;
  gptImagePrompt?: string | null;
  aiWorkflowMeta?: Prisma.JsonValue | null;
  organicMeta?: unknown;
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

function creativePurposeEnum(value: string, isOrganic: boolean) {
  if (!isOrganic) return labelToEnum(value);
  if (/facebook/i.test(value)) return "FACEBOOK_POST";
  if (/story/i.test(value)) return "STORY_CREATIVE";
  if (/instagram|pinterest|threads|twitter|x organic|linkedin|organic/i.test(value)) return "INSTAGRAM_POST";
  return "INSTAGRAM_POST";
}

export function toCreativeToneEnum(value: string) {
  const normalized = value.toLowerCase();
  if (normalized.includes("premium")) return "PREMIUM";
  if (normalized.includes("luxury") || normalized.includes("luxe")) return "LUXURY";
  if (normalized.includes("emotion")) return "EMOTIONAL";
  if (normalized.includes("minimal")) return "MINIMAL";
  if (normalized.includes("high ctr") || normalized.includes("converting") || normalized.includes("performance")) return "HIGH_CTR";
  if (normalized.includes("corporate")) return "CORPORATE";

  const enumValue = labelToEnum(value);
  const allowed = new Set(["PREMIUM", "LUXURY", "EMOTIONAL", "MINIMAL", "HIGH_CTR", "CORPORATE"]);
  return allowed.has(enumValue) ? enumValue : "PREMIUM";
}

function creativeToneEnum(value: string, isOrganic: boolean) {
  if (isOrganic) return "EMOTIONAL";
  return toCreativeToneEnum(value);
}

export async function generateCampaignCreative(creative: CampaignCreativeWithCampaign, userId?: string | null) {
  const client = creative.campaign.client;
  if (!client.logoUrl) {
    throw new Error("Client logo is required before generating campaign creatives.");
  }
  if (!client.brandColors.length || !client.fonts.length) {
    throw new Error("Client brand colors and fonts are required before generating campaign creatives.");
  }

  const logoAsset = await prisma.brandAsset.findFirst({
    where: { clientId: client.id, type: "LOGO", mimeType: { startsWith: "image/" } },
    orderBy: { createdAt: "desc" },
  });

  if (!logoAsset || !fs.existsSync(logoAsset.filePath)) {
    throw new Error("Client logo file is missing. Upload or replace the logo before generating.");
  }
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const isOrganic = creative.campaign.calendarMode === "organic" || Boolean(creative.organicMeta);
  const [ideationRules, learningInsights, platformRules] = await Promise.all([
    getClientIdeationRules(client.id, isOrganic ? "ORGANIC" : "AD"),
    getRelevantLearningInsights({ industry: client.industry, platform: creative.platform, purpose: creative.purpose }),
    getPlatformRules(creative.platform, creative.purpose),
  ]);

  if (isOrganic) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  const promptInput = isOrganic
    ? buildOrganicCampaignPromptInput({ creative: creative as never, ideationRules, learningInsights, platformRules })
    : {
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
        extraInstructions: [
          `This creative must promote only this offer: ${creative.offerBucket}. Do not include any other treatment, service, price, or discount.`,
          creative.treatmentName ? `Treatment name: ${creative.treatmentName}.` : null,
          creative.priceText ? `Primary price text: ${creative.priceText}.` : null,
          creative.originalPriceText ? `Original price text: ${creative.originalPriceText}.` : null,
          creative.discountText ? `Discount badge text: ${creative.discountText}.` : null,
          creative.visualDirection ? `Shared campaign visual style: ${creative.visualDirection}` : null,
          creative.primaryText,
          creative.caption ? `Caption direction: ${creative.caption}` : null,
          `Campaign hook angle: ${creative.hookAngle}.`,
        ]
          .filter(Boolean)
          .join(" "),
        campaignObjective: creative.campaign.objective,
        targetAudience: `${client.industry} prospects for ${creative.offerBucket || creative.headline}`,
        funnelStage: creative.funnelStage,
        platformPlacement: creative.platform,
        primaryPainPoint: "They need a clear, credible reason to stop scrolling and book.",
        proofTrustElement: "Use brand credibility, treatment clarity, and clean premium design as trust signals.",
        offerUrgency: creative.offer,
        complianceNotes: "Avoid guaranteed medical/body results, unrealistic before-after claims, and unsupported promises.",
        visualStyle: creative.visualDirection || "Performance-focused premium social media ad creative",
        compositionStyle: "Hero offer layout with clear copy hierarchy and strong CTA zone",
        copyDensity: "Balanced",
        logoPlacement: "Top-left corner",
        ctaPlacement: "Bottom-right high-attention area",
        outputFormat: "PNG",
        selectedReferenceCount: 0,
        ideationRules,
        learningInsights,
        platformRules,
      };
  const creativeBrief = buildCreativeBrief(promptInput);
  const aiAdCopy =
    creative.aiAdCopy ||
    buildAdCopyPayload({
      headline: creative.headline,
      subheadline: creative.subheadline,
      cta: creative.cta,
      caption: creative.caption,
      primaryText: creative.primaryText,
      hookAngle: creative.hookAngle,
    });
  const prompt =
    creative.gptImagePrompt ||
    (await generateGptImagePrompt({
      workflow: isOrganic ? "organic" : "campaign",
      sourceBrief: creative.campaign.objective,
      aiCopy: aiAdCopy,
      client: {
        name: client.name,
        industry: client.industry,
        brandColors: client.brandColors,
        fonts: client.fonts,
        guidelinesText: client.guidelinesText,
        memoryInstructions: client.memoryInstructions,
      },
      dimension: creative.dimension,
      platform: creative.platform,
      purpose: creative.purpose,
      visualDirection: creative.visualDirection,
      complianceNotes: promptInput.complianceNotes,
    }));
  const costUsd = estimateImageCost(creative.dimension);

  await prisma.campaignCreative.update({
    where: { id: creative.id },
    data: {
      aiAdCopy: aiAdCopy as Prisma.InputJsonValue,
      gptImagePrompt: prompt,
      aiWorkflowMeta: {
        copyProvider: "openai",
        copyModel: getGptModel("planning"),
        promptProvider: "openai",
        promptModel: process.env.OPENAI_PROMPT_MODEL || process.env.OPENAI_PLANNER_MODEL || "gpt-4o-mini",
        imageProvider: "openai",
        imageModel: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
      } as Prisma.InputJsonValue,
    },
  });

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await openai.images.edit({
    model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
    prompt,
    size: openAiSizeForDimension(creative.dimension) as "1024x1024",
    n: 1,
    image: [await toFile(fs.createReadStream(logoAsset.filePath), logoAsset.fileName, { type: logoAsset.mimeType })],
  } as never);

  const base64 = response.data?.[0]?.b64_json;
  if (!base64) {
    throw new Error("OpenAI did not return an image payload.");
  }

  const saved = await saveBase64Image(base64, client.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  const generation = await prisma.creativeGeneration.create({
    data: {
      clientId: client.id,
      userId: userId || undefined,
      purpose: creativePurposeEnum(creative.purpose, isOrganic) as never,
      dimension: creative.dimension,
      tone: creativeToneEnum(creative.campaign.tone, isOrganic) as never,
      headline: creative.headline,
      subheadline: creative.subheadline || undefined,
      cta: creative.cta || undefined,
      offer: creative.offer || undefined,
      extraInstructions: promptInput.extraInstructions,
      prompt,
      creativeBrief,
      imageUrl: saved.publicUrl,
      imagePath: saved.filePath,
      sourceAssetIds: [logoAsset.id],
      referenceImageCount: 0,
      costUsd,
    },
  });

  await prisma.brandAsset.create({
    data: {
      clientId: client.id,
      type: "GENERATED",
      fileName: saved.fileName,
      filePath: saved.filePath,
      mimeType: saved.mimeType,
      sizeBytes: saved.sizeBytes,
    },
  });

  return { generation, costUsd };
}
