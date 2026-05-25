import fs from "node:fs";
import type { Prisma } from "@prisma/client";
import OpenAI from "openai";
import { toFile } from "openai/uploads";
import { prisma } from "./prisma";
import { saveBase64Image } from "./storage";
import { estimateImageCost, openAiSizeForDimension } from "./creative";
import { generateCampaignCreative } from "./campaign-generation";
import { generateGptImagePrompt } from "./ai-workflow";
import { CREATIVE_ORIGINALITY_POLICY, ORIGINALITY_NEGATIVE_PROMPTS } from "./creative-originality";
import { BRAND_CONSISTENCY_NEGATIVE_PROMPTS } from "./brand-consistency";
import { buildSmmAgentWorkflowMeta } from "./smm-agent";

type SmmRunApprovalState = {
  approvedAt?: Date | string | null;
  status?: string | null;
};

type SmmCarouselSlidePlan = {
  sortOrder: number;
  slideTitle: string;
  mainCopy: string;
  designInstructions: string;
  visualComposition: string;
  typographyDirection: string;
  colorUsage: string;
  iconSuggestions: string;
  imagePromptDirection: string;
  transitionIdea: string;
};

export function assertSmmRunApproved(run: SmmRunApprovalState) {
  if (!run.approvedAt) {
    throw new Error("AI SMM agent run must be approved before prompt writing or image generation can start.");
  }
}

function parseCarouselPlan(value: Prisma.JsonValue | null | undefined): SmmCarouselSlidePlan[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => item as Record<string, unknown>)
    .map((item, index) => ({
      sortOrder: Number(item.sortOrder || index + 1),
      slideTitle: String(item.slideTitle || ""),
      mainCopy: String(item.mainCopy || ""),
      designInstructions: String(item.designInstructions || ""),
      visualComposition: String(item.visualComposition || ""),
      typographyDirection: String(item.typographyDirection || ""),
      colorUsage: String(item.colorUsage || ""),
      iconSuggestions: String(item.iconSuggestions || ""),
      imagePromptDirection: String(item.imagePromptDirection || ""),
      transitionIdea: String(item.transitionIdea || ""),
    }))
    .filter((slide) => slide.slideTitle && slide.mainCopy);
}

async function saveOpenAiImageResponse(response: Awaited<ReturnType<OpenAI["images"]["generate"]>>, prefix: string) {
  const rawPayload = response.data?.[0]?.b64_json;
  const rawUrl = response.data?.[0]?.url;

  if (rawPayload) {
    const cleanBase64 = rawPayload.startsWith("data:") ? rawPayload.split(",")[1] ?? rawPayload : rawPayload;
    return saveBase64Image(cleanBase64, prefix);
  }

  if (rawUrl) {
    const res = await fetch(rawUrl);
    if (!res.ok) throw new Error(`Image fetch failed: ${res.status}`);
    const arrayBuffer = await res.arrayBuffer();
    return saveBase64Image(Buffer.from(arrayBuffer).toString("base64"), prefix);
  }

  throw new Error("Image payload missing from OpenAI response.");
}

async function getCampaignTotalCostUsd(campaignId: string) {
  const [singleImageCosts, carouselSlideCosts] = await Promise.all([
    prisma.creativeGeneration.aggregate({
      where: { campaignCreative: { campaignId } },
      _sum: { costUsd: true },
    }),
    prisma.carouselSlide.aggregate({
      where: { batch: { campaignCreative: { campaignId } } },
      _sum: { costUsd: true },
    }),
  ]);

  return Number(singleImageCosts._sum.costUsd || 0) + Number(carouselSlideCosts._sum.costUsd || 0);
}

async function finishSmmCampaign(campaignId: string) {
  const [failed, pending, totalCostUsd] = await Promise.all([
    prisma.campaignCreative.count({ where: { campaignId, status: "failed" } }),
    prisma.campaignCreative.count({ where: { campaignId, status: { in: ["planned", "generating", "stopped"] } } }),
    getCampaignTotalCostUsd(campaignId),
  ]);

  await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: pending || failed ? "partial" : "completed",
      controlStatus: "idle",
      generationFinishedAt: new Date(),
      totalCostUsd,
    },
  });

  return { failed, pending, totalCostUsd };
}

async function generateSmmCarouselCreative(creative: any, userId?: string | null) {
  const client = creative.campaign.client;
  const slides = parseCarouselPlan(creative.carouselPlan);
  const expectedSlideCount = creative.carouselSlideCount || 5;

  if (slides.length !== expectedSlideCount) {
    throw new Error(`Carousel row requires ${expectedSlideCount} planned slides before generation.`);
  }
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }
  if (!client.brandColors.length || !client.fonts.length) {
    throw new Error("Client brand colors and fonts are required before generating carousel creatives.");
  }

  const logoAsset = await prisma.brandAsset.findFirst({
    where: { clientId: client.id, type: "LOGO", mimeType: { startsWith: "image/" } },
    orderBy: { createdAt: "desc" },
  });
  const logoStreamFile = logoAsset && fs.existsSync(logoAsset.filePath) ? logoAsset : null;
  const slidesWithPrompts = [];

  for (const slide of slides) {
    const imagePrompt = await generateGptImagePrompt({
      workflow: "carousel",
      sourceBrief: creative.campaign.originalPrompt || creative.campaign.objective,
      aiCopy: {
        slideTitle: slide.slideTitle,
        mainCopy: slide.mainCopy,
        designInstructions: slide.designInstructions,
        visualComposition: slide.visualComposition,
        transitionIdea: slide.transitionIdea,
      },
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
      purpose: "AI SMM Carousel Slide",
      visualDirection: slide.visualComposition || slide.imagePromptDirection,
      complianceNotes: "Organic carousel only. Avoid ad-banner style, hard selling, unsupported claims, and invented brand details.",
    });
    slidesWithPrompts.push({ ...slide, imagePrompt });
  }

  const batch = await prisma.carouselBatch.create({
    data: {
      clientId: client.id,
      userId: userId || undefined,
      topic: creative.headline,
      platform: creative.platform,
      slideCount: expectedSlideCount,
      contentType: creative.offerBucket || "Organic Carousel",
      toneStyle: creative.campaign.tone,
      status: "generating",
      slides: {
        create: slidesWithPrompts.map((slide) => ({
          sortOrder: slide.sortOrder,
          slideTitle: slide.slideTitle,
          mainCopy: slide.mainCopy,
          designInstructions: slide.designInstructions,
          visualComposition: slide.visualComposition,
          typographyDirection: slide.typographyDirection,
          colorUsage: slide.colorUsage,
          iconSuggestions: slide.iconSuggestions,
          imagePrompt: slide.imagePrompt,
          transitionIdea: slide.transitionIdea,
          status: "planned",
        })),
      },
    },
    include: { slides: { orderBy: { sortOrder: "asc" } } },
  });

  await prisma.campaignCreative.update({
    where: { id: creative.id },
    data: {
      carouselBatchId: batch.id,
      gptImagePrompt: slidesWithPrompts.map((slide) => `Slide ${slide.sortOrder}: ${slide.imagePrompt}`).join("\n\n"),
      aiWorkflowMeta: buildSmmAgentWorkflowMeta() as Prisma.InputJsonValue,
    },
  });

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const imageModel = process.env.OPENAI_IMAGE_MODEL || "gpt-image-2";
  const results = [];

  for (const slide of batch.slides) {
    await prisma.carouselSlide.update({ where: { id: slide.id }, data: { status: "generating" } });
    try {
      const slideImagePrompt = [
        "Role: senior graphic designer and organic social media content strategist.",
        "This is an AI SMM Agent carousel slide generated only after master approval.",
        CREATIVE_ORIGINALITY_POLICY,
        "",
        "Client brand kit:",
        `Client name: ${client.name}. Industry: ${client.industry}`,
        `Allowed brand colors: ${client.brandColors.join(", ")}`,
        `Allowed fonts: ${client.fonts.join(", ")}`,
        "",
        "AI-planned slide content:",
        `Slide: ${slide.slideTitle}`,
        `Slide copy: ${slide.mainCopy}`,
        `Design instructions: ${slide.designInstructions}`,
        `Visual composition: ${slide.visualComposition}`,
        `Color usage: ${slide.colorUsage}`,
        "",
        "Final image prompt:",
        slide.imagePrompt,
        "",
        "Negative prompt:",
        ORIGINALITY_NEGATIVE_PROMPTS,
        BRAND_CONSISTENCY_NEGATIVE_PROMPTS,
      ].join("\n");

      const size = openAiSizeForDimension(creative.dimension) as "1024x1024";
      const response = logoStreamFile
        ? await openai.images.edit({
            model: imageModel,
            prompt: slideImagePrompt,
            size,
            n: 1,
            image: [await toFile(fs.createReadStream(logoStreamFile.filePath), logoStreamFile.fileName, { type: logoStreamFile.mimeType })],
          } as never)
        : await openai.images.generate({
            model: imageModel,
            prompt: slideImagePrompt,
            size,
            n: 1,
            response_format: "b64_json",
          } as never);

      const prefix = `${client.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-smm-carousel-${slide.sortOrder}`;
      const saved = await saveOpenAiImageResponse(response as never, prefix);
      const costUsd = estimateImageCost(creative.dimension);

      await prisma.carouselSlide.update({
        where: { id: slide.id },
        data: {
          status: "completed",
          imageUrl: saved.publicUrl,
          imagePath: saved.filePath,
          costUsd,
          errorMessage: null,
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
      results.push({ id: slide.id, status: "completed" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Carousel slide generation failed.";
      await prisma.carouselSlide.update({
        where: { id: slide.id },
        data: { status: "failed", errorMessage: message },
      });
      results.push({ id: slide.id, status: "failed", error: message });
    }
  }

  const failedCount = await prisma.carouselSlide.count({ where: { batchId: batch.id, status: "failed" } });
  await prisma.carouselBatch.update({
    where: { id: batch.id },
    data: { status: failedCount ? "completed_with_errors" : "completed" },
  });

  if (failedCount) {
    throw new Error(`${failedCount} carousel slide${failedCount === 1 ? "" : "s"} failed to generate.`);
  }

  return { batchId: batch.id, results };
}

export async function generateSmmCampaignAssets(campaignId: string, userId?: string | null) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      client: true,
      aiSmmRunClient: { include: { run: true } },
      creatives: {
        where: { status: { in: ["planned", "failed"] } },
        orderBy: { sortOrder: "asc" },
        include: { campaign: { include: { client: true } } },
      },
    },
  });
  if (!campaign) throw new Error("Campaign not found.");
  if (campaign.aiSmmRunClient?.run) {
    assertSmmRunApproved(campaign.aiSmmRunClient.run);
  }

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: { status: "generating", controlStatus: "idle", generationStartedAt: new Date(), generationFinishedAt: null },
  });

  const results = [];
  for (let idx = 0; idx < campaign.creatives.length; idx++) {
    const creative = campaign.creatives[idx];
    await prisma.campaignCreative.update({ where: { id: creative.id }, data: { status: "generating", errorMessage: null } });
    try {
      if (creative.assetFormat === "carousel") {
        const carousel = await generateSmmCarouselCreative(creative, userId);
        await prisma.campaignCreative.update({
          where: { id: creative.id },
          data: { status: "completed", carouselBatchId: carousel.batchId, errorMessage: null },
        });
        results.push({ id: creative.id, status: "completed", assetFormat: "carousel" });
      } else {
        const generated = await generateCampaignCreative(creative, userId);
        await prisma.campaignCreative.update({
          where: { id: creative.id },
          data: { status: "completed", creativeGenerationId: generated.generation.id, errorMessage: null },
        });
        results.push({ id: creative.id, status: "completed", assetFormat: "single_image" });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "AI SMM creative generation failed.";
      await prisma.campaignCreative.update({
        where: { id: creative.id },
        data: { status: "failed", errorMessage: message },
      });
      results.push({ id: creative.id, status: "failed", error: message });
    }

    if (idx < campaign.creatives.length - 1) {
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  const summary = await finishSmmCampaign(campaign.id);
  return { results, ...summary };
}

export async function generateApprovedSmmRun(runId: string, userId?: string | null) {
  const run = await prisma.aiSmmAgentRun.findUnique({
    where: { id: runId },
    include: { clients: { include: { campaign: true }, orderBy: { createdAt: "asc" } } },
  });
  if (!run) throw new Error("AI SMM agent run not found.");
  assertSmmRunApproved(run);

  await prisma.aiSmmAgentRun.update({
    where: { id: run.id },
    data: { status: "generating", generationStartedAt: new Date(), generationFinishedAt: null },
  });

  const results = [];
  for (const runClient of run.clients) {
    if (!runClient.campaignId || runClient.status === "skipped") {
      results.push({ id: runClient.id, status: runClient.status });
      continue;
    }
    await prisma.aiSmmRunClient.update({ where: { id: runClient.id }, data: { status: "generating" } });
    try {
      const result = await generateSmmCampaignAssets(runClient.campaignId, userId);
      const status = result.failed || result.pending ? "partial" : "completed";
      await prisma.aiSmmRunClient.update({ where: { id: runClient.id }, data: { status } });
      results.push({ id: runClient.id, status, result });
    } catch (error) {
      const message = error instanceof Error ? error.message : "AI SMM client generation failed.";
      await prisma.aiSmmRunClient.update({
        where: { id: runClient.id },
        data: { status: "failed", skippedReason: message },
      });
      results.push({ id: runClient.id, status: "failed", error: message });
    }
  }

  const latestRun = await prisma.aiSmmAgentRun.findUniqueOrThrow({
    where: { id: run.id },
    include: { clients: { include: { campaign: true } } },
  });
  const totalCostUsd = await Promise.all(
    latestRun.clients
      .filter((client) => client.campaignId)
      .map((client) => getCampaignTotalCostUsd(client.campaignId as string)),
  ).then((costs) => costs.reduce((total, cost) => total + cost, 0));
  const failedCount = latestRun.clients.filter((client) => client.status === "failed").length;
  const pendingCount = latestRun.clients.filter((client) => ["planned", "generating", "partial"].includes(client.status)).length;

  await prisma.aiSmmAgentRun.update({
    where: { id: run.id },
    data: {
      status: pendingCount || failedCount ? "partial" : "completed",
      generationFinishedAt: new Date(),
      totalCostUsd,
    },
  });

  return { results, failed: Boolean(failedCount), pending: Boolean(pendingCount), totalCostUsd };
}
