import fs from "node:fs";
import OpenAI from "openai";
import { toFile } from "openai/uploads";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { getClientIdeationRules } from "@/lib/creative-context";
import { saveImageBuffer } from "@/lib/storage";
import {
  buildGoogleDisplayImagePrompt,
  buildGoogleDisplayPlan,
  type GoogleDisplayPlan,
  type GoogleDisplayCreativePlan,
  type GoogleDisplayPlanInput,
  validateGoogleDisplayPlan,
} from "@/lib/google-display";
import { generateGptImagePrompt, generateStrategy, parseAiJson } from "@/lib/ai-workflow";

const MAX_GOOGLE_DISPLAY_IMAGE_BYTES = 5120 * 1024;
const COST_PER_DISPLAY_ASSET_USD = 0.06;

type GenerateGoogleDisplayBatchInput = {
  clientId: string;
  userId: string;
  brief: string;
  objective: string;
  audience: string;
  offer?: string | null;
  landingPageUrl?: string | null;
  tone: string;
  complianceNotes?: string | null;
};

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "google-display";
}

function openAiSizeForDisplayAsset(creative: GoogleDisplayCreativePlan) {
  const ratio = creative.width / creative.height;
  if (ratio > 1.2) return "1536x1024";
  return "1024x1024";
}

async function exportExactGoogleDisplayImage(base64: string, creative: GoogleDisplayCreativePlan) {
  const source = Buffer.from(base64, "base64");
  let buffer = await sharp(source)
    .resize(creative.width, creative.height, {
      fit: "cover",
      position: "center",
      withoutEnlargement: false,
    })
    .png({ compressionLevel: 9, quality: 90 })
    .toBuffer();

  if (buffer.length > MAX_GOOGLE_DISPLAY_IMAGE_BYTES) {
    buffer = await sharp(source)
      .resize(creative.width, creative.height, {
        fit: "cover",
        position: "center",
        withoutEnlargement: false,
      })
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer();
  }

  return { buffer, extension: buffer.length > MAX_GOOGLE_DISPLAY_IMAGE_BYTES ? "jpg" as const : "png" as const };
}

async function generateOneAsset(params: {
  openai: OpenAI;
  logoAsset: { filePath: string; fileName: string; mimeType: string; id: string };
  promptInput: GoogleDisplayPlanInput;
  creative: GoogleDisplayCreativePlan;
  clientName: string;
}) {
  const prompt = params.creative.imagePrompt || buildGoogleDisplayImagePrompt(params.promptInput, params.creative);
  const response = await params.openai.images.edit({
    model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
    prompt,
    size: openAiSizeForDisplayAsset(params.creative) as "1024x1024",
    n: 1,
    image: [await toFile(fs.createReadStream(params.logoAsset.filePath), params.logoAsset.fileName, { type: params.logoAsset.mimeType })],
  } as never);
  const base64 = response.data?.[0]?.b64_json;
  if (!base64) throw new Error("OpenAI did not return an image payload.");

  const exported = await exportExactGoogleDisplayImage(base64, params.creative);
  return saveImageBuffer(exported.buffer, {
    prefix: `${slugify(params.clientName)}-gdn-${params.creative.width}x${params.creative.height}`,
    extension: exported.extension,
  });
}

async function buildGoogleDisplayAdsPlan(input: GoogleDisplayPlanInput) {
  const template = buildGoogleDisplayPlan(input);
  const system = [
    "You are a senior Google Display Ads strategist and performance copywriter.",
    "Create the complete Google Display plan as valid JSON only.",
    "Preserve exactly 20 creative rows, their sortOrder, width, height, and format from the provided template.",
    "Rewrite strategy, angles, ad copy, psychology, and visual direction with brand-aware audience psychology.",
    "Do not generate image prompts. GPT will write final image prompts after your plan.",
  ].join("\n");
  const raw = await generateStrategy({
    system,
    temperature: 0.35,
    maxTokens: 8192,
    messages: [
      {
        role: "user",
        content: [
          "Client and campaign input:",
          JSON.stringify(input),
          "",
          "Required JSON shape and fixed dimensions template:",
          JSON.stringify(template),
          "",
          "Return only the completed JSON object.",
        ].join("\n"),
      },
    ],
  });
  const plan = parseAiJson<GoogleDisplayPlan>(raw);
  const errors = validateGoogleDisplayPlan(plan, {
    client: input.client,
    sourceText: [input.brief, input.offer, input.complianceNotes, input.ideationRules?.map((rule) => rule.instruction).join(" ")].filter(Boolean).join(" "),
    tone: input.tone,
  });
  if (errors.length) {
    throw new Error(`AI Google Display plan failed validation: ${errors.join(" | ")}`);
  }

  const creatives = [];
  for (const creative of plan.creatives) {
    const imagePrompt = await generateGptImagePrompt({
      workflow: "google-display",
      sourceBrief: input.brief,
      aiCopy: {
        angle: creative.angle,
        psychology: creative.psychology,
        headline: creative.headline,
        subheadline: creative.subheadline,
        description: creative.description,
        cta: creative.cta,
        supportingCopy: creative.supportingCopy,
        conversionReasoning: creative.conversionReasoning,
      },
      client: input.client,
      dimension: `${creative.width}x${creative.height}`,
      platform: "Google Display",
      purpose: creative.angle,
      visualDirection: creative.visualDirection,
      complianceNotes: input.complianceNotes,
    });
    creatives.push({ ...creative, imagePrompt });
  }

  return { ...plan, creatives };
}

export async function generateGoogleDisplayBatch(input: GenerateGoogleDisplayBatchInput) {
  const client = await prisma.client.findUnique({ where: { id: input.clientId } });
  if (!client) throw new Error("Client not found.");
  if (!client.logoUrl) throw new Error("Client logo is required before generating Google Display assets.");
  if (!client.brandColors.length || !client.fonts.length) {
    throw new Error("Client brand colors and fonts are required before generating Google Display assets.");
  }

  const logoAsset = await prisma.brandAsset.findFirst({
    where: { clientId: client.id, type: "LOGO", mimeType: { startsWith: "image/" } },
    orderBy: { createdAt: "desc" },
  });
  if (!logoAsset || !fs.existsSync(logoAsset.filePath)) {
    throw new Error("Client logo file is missing. Upload or replace the logo before generating.");
  }
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not configured.");

  const ideationRules = await getClientIdeationRules(client.id, "AD");
  const promptInput: GoogleDisplayPlanInput = {
    client: {
      name: client.name,
      industry: client.industry,
      brandColors: client.brandColors,
      fonts: client.fonts,
      guidelinesText: client.guidelinesText,
      memoryInstructions: client.memoryInstructions,
    },
    brief: input.brief,
    objective: input.objective,
    audience: input.audience,
    offer: input.offer,
    landingPageUrl: input.landingPageUrl,
    tone: input.tone,
    complianceNotes: input.complianceNotes,
    ideationRules,
  };

  const plan = await buildGoogleDisplayAdsPlan(promptInput);
  const validationErrors = validateGoogleDisplayPlan(plan, {
    client: promptInput.client,
    sourceText: [input.brief, input.offer, input.complianceNotes, ideationRules.map((rule) => rule.instruction).join(" ")].filter(Boolean).join(" "),
  });
  if (validationErrors.length) {
    throw new Error(`Google Display plan failed validation: ${validationErrors.join(" | ")}`);
  }

  const batch = await prisma.googleDisplayBatch.create({
    data: {
      clientId: client.id,
      userId: input.userId,
      title: `${client.name} Google Display Ads`,
      brief: input.brief,
      objective: input.objective,
      audience: input.audience,
      offer: input.offer || null,
      landingPageUrl: input.landingPageUrl || null,
      tone: input.tone,
      complianceNotes: input.complianceNotes || null,
      status: "generating",
      strategy: plan.strategy,
      responsiveAssets: plan.responsiveAssets,
      creatives: {
        create: plan.creatives.map((creative) => ({
          sortOrder: creative.sortOrder,
          width: creative.width,
          height: creative.height,
          format: creative.format,
          angle: creative.angle,
          psychology: creative.psychology,
          headline: creative.headline,
          subheadline: creative.subheadline || null,
          description: creative.description,
          cta: creative.cta,
          supportingCopy: creative.supportingCopy || null,
          microCopy: creative.microCopy || null,
          visualDirection: creative.visualDirection,
          imagePrompt: buildGoogleDisplayImagePrompt(promptInput, creative),
          audienceIntent: creative.audienceIntent,
          funnelStage: creative.funnelStage,
          emotionalTrigger: creative.emotionalTrigger,
          conversionReasoning: creative.conversionReasoning,
          sourceAssetIds: [logoAsset.id],
          costUsd: COST_PER_DISPLAY_ASSET_USD,
          status: "planned",
        })),
      },
    },
    include: { creatives: { orderBy: { sortOrder: "asc" } } },
  });

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const results = [];
  let totalCost = 0;

  for (const creative of plan.creatives) {
    const row = batch.creatives.find((item) => item.sortOrder === creative.sortOrder);
    if (!row) continue;
    await prisma.googleDisplayCreative.update({ where: { id: row.id }, data: { status: "generating", errorMessage: null } });
    try {
      const saved = await generateOneAsset({ openai, logoAsset, promptInput, creative, clientName: client.name });
      totalCost += COST_PER_DISPLAY_ASSET_USD;
      await prisma.googleDisplayCreative.update({
        where: { id: row.id },
        data: {
          status: "completed",
          imageUrl: saved.publicUrl,
          imagePath: saved.filePath,
          format: saved.mimeType === "image/jpeg" ? "JPG" : "PNG",
          costUsd: COST_PER_DISPLAY_ASSET_USD,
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
      results.push({ id: row.id, status: "completed", downloadUrl: saved.publicUrl });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Google Display asset generation failed.";
      await prisma.googleDisplayCreative.update({
        where: { id: row.id },
        data: { status: "failed", errorMessage: message },
      });
      results.push({ id: row.id, status: "failed", error: message });
    }
  }

  const failedCount = await prisma.googleDisplayCreative.count({ where: { batchId: batch.id, status: "failed" } });
  const completedBatch = await prisma.googleDisplayBatch.update({
    where: { id: batch.id },
    data: {
      status: failedCount ? "completed_with_errors" : "completed",
      totalCostUsd: totalCost,
      completedAt: new Date(),
    },
    include: { client: true, creatives: { orderBy: { sortOrder: "asc" } } },
  });

  return { batch: completedBatch, results };
}
