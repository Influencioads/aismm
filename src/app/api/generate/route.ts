import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import OpenAI from "openai";
import { toFile } from "openai/uploads";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { buildCreativeBrief, buildCreativePrompt, estimateImageCost, labelToEnum, openAiSizeForDimension } from "@/lib/creative";
import { getClientIdeationRules, getPlatformRules, getRelevantLearningInsights } from "@/lib/creative-context";
import { requireUser } from "@/lib/session";
import { saveBase64Image, saveImageBuffer } from "@/lib/storage";
import sharp from "sharp";

const MAX_REFERENCE_FILES = 15;
const MAX_REFERENCE_FILE_SIZE = 25 * 1024 * 1024;

const generationSchema = z.object({
  clientId: z.string(),
  purpose: z.string(),
  dimension: z.enum(["1:1", "4:5", "9:16", "16:9"]),
  headline: z.string().min(2),
  subheadline: z.string().optional(),
  cta: z.string().optional(),
  offer: z.string().optional(),
  extraInstructions: z.string().optional(),
  tone: z.string(),
  campaignObjective: z.string().optional(),
  targetAudience: z.string().optional(),
  funnelStage: z.string().optional(),
  platformPlacement: z.string().optional(),
  primaryPainPoint: z.string().optional(),
  proofTrustElement: z.string().optional(),
  offerUrgency: z.string().optional(),
  complianceNotes: z.string().optional(),
  visualStyle: z.string().optional(),
  compositionStyle: z.string().optional(),
  copyDensity: z.string().optional(),
  logoPlacement: z.string().optional(),
  ctaPlacement: z.string().optional(),
  outputFormat: z.string().optional(),
});

function formValue(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value : undefined;
}

async function parseGenerationRequest(request: Request) {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const referenceFiles = form
      .getAll("referenceFiles")
      .filter((value): value is File => value instanceof File && value.size > 0);
    const fields = Object.fromEntries(
      Object.keys(generationSchema.shape).map((key) => [key, formValue(form, key)]),
    );
    return { parsed: generationSchema.safeParse(fields), referenceFiles };
  }

  return { parsed: generationSchema.safeParse(await request.json()), referenceFiles: [] as File[] };
}

async function saveTemporaryReferenceFiles(files: File[]) {
  if (!files.length) return { tempDir: "", files: [] as Array<{ filePath: string }> };
  const tempDir = path.join(process.cwd(), "storage", "tmp", "generation-references", crypto.randomUUID());
  await fsp.mkdir(tempDir, { recursive: true });
  const saved = await Promise.all(
    files.map(async (file, index) => {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-") || `reference-${index + 1}.png`;
      const filePath = path.join(tempDir, `${index + 1}-${safeName}`);
      await fsp.writeFile(filePath, Buffer.from(await file.arrayBuffer()));
      return { filePath };
    }),
  );
  return { tempDir, files: saved };
}

export async function POST(request: Request) {
  const user = await requireUser();
  const { parsed, referenceFiles } = await parseGenerationRequest(request);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid creative generation request." }, { status: 400 });
  }
  if (referenceFiles.length > MAX_REFERENCE_FILES) {
    return NextResponse.json({ error: `Upload up to ${MAX_REFERENCE_FILES} design inspiration references only.` }, { status: 400 });
  }
  const invalidReference = referenceFiles.find((file) => !file.type.startsWith("image/") || file.size > MAX_REFERENCE_FILE_SIZE);
  if (invalidReference) {
    return NextResponse.json({ error: "Reference images must be image files up to 25MB each." }, { status: 400 });
  }

  const client = await prisma.client.findUnique({ where: { id: parsed.data.clientId } });
  if (!client) {
    return NextResponse.json({ error: "Client not found." }, { status: 404 });
  }
  if (!client.logoUrl) {
    return NextResponse.json({ error: "Client logo is required before generating creatives." }, { status: 400 });
  }
  if (!client.brandColors.length || !client.fonts.length) {
    return NextResponse.json({ error: "Client brand colors and fonts are required before generating creatives." }, { status: 400 });
  }

  const logoAsset = await prisma.brandAsset.findFirst({
    where: { clientId: client.id, type: "LOGO", mimeType: { startsWith: "image/" } },
    orderBy: { createdAt: "desc" },
  });

  if (!logoAsset || !fs.existsSync(logoAsset.filePath)) {
    return NextResponse.json({ error: "Client logo file is missing. Upload or replace the logo before generating." }, { status: 400 });
  }

  const [ideationRules, learningInsights, platformRules] = await Promise.all([
    getClientIdeationRules(client.id, "AD"),
    getRelevantLearningInsights({ industry: client.industry, platform: parsed.data.platformPlacement, purpose: parsed.data.purpose }),
    getPlatformRules(parsed.data.platformPlacement, parsed.data.purpose),
  ]);

  const promptInput = {
    client: {
      name: client.name,
      industry: client.industry,
      brandColors: client.brandColors,
      fonts: client.fonts,
      brandGuidelines: client.guidelinesText,
      memoryInstructions: client.memoryInstructions,
      logoUrl: client.logoUrl,
    },
    ...parsed.data,
    selectedReferenceCount: referenceFiles.length,
    ideationRules,
    learningInsights,
    platformRules,
  };
  const creativeBrief = buildCreativeBrief(promptInput);
  const prompt = buildCreativePrompt(promptInput);
  const sourceAssetIds = [logoAsset.id];
  let tempDir = "";

  const costUsd = estimateImageCost(parsed.data.dimension);

  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not configured.");
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const savedReferences = await saveTemporaryReferenceFiles(referenceFiles);
    tempDir = savedReferences.tempDir;
    const imageInputs = [
      await toFile(fs.createReadStream(logoAsset.filePath), logoAsset.fileName, { type: logoAsset.mimeType }),
      ...(await Promise.all(
        savedReferences.files.map((asset) => toFile(fs.createReadStream(asset.filePath), path.basename(asset.filePath), { type: "image/png" })),
      )),
    ];
    const response = await openai.images.edit({
      model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
      prompt,
      size: openAiSizeForDimension(parsed.data.dimension) as "1024x1024",
      n: 1,
      image: imageInputs,
    } as never);

    const image = response.data?.[0];
    const base64 = image?.b64_json;
    if (!base64) {
      throw new Error("OpenAI did not return an image payload.");
    }

    let imageBuffer: any = Buffer.from(base64, "base64");
    const isJpg = parsed.data.outputFormat?.toUpperCase() === "JPG";
    if (isJpg) {
      imageBuffer = await sharp(imageBuffer).jpeg({ quality: 90 }).toBuffer();
    }

    const saved = await saveImageBuffer(imageBuffer, {
      prefix: client.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      extension: isJpg ? "jpg" : "png",
    });

    const generation = await prisma.creativeGeneration.create({
      data: {
        clientId: client.id,
        userId: user.id,
        purpose: labelToEnum(parsed.data.purpose) as never,
        dimension: parsed.data.dimension,
        tone: labelToEnum(parsed.data.tone) as never,
        headline: parsed.data.headline,
        subheadline: parsed.data.subheadline,
        cta: parsed.data.cta,
        offer: parsed.data.offer,
        extraInstructions: parsed.data.extraInstructions,
        prompt,
        creativeBrief,
        imageUrl: saved.publicUrl,
        imagePath: saved.filePath,
        sourceAssetIds,
        referenceImageCount: referenceFiles.length,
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

    return NextResponse.json({ generation: { ...generation, costUsd, creativeBrief, downloadUrl: saved.publicUrl } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Generation failed.";
    const failed = await prisma.creativeGeneration.create({
      data: {
        clientId: client.id,
        userId: user.id,
        purpose: labelToEnum(parsed.data.purpose) as never,
        dimension: parsed.data.dimension,
        tone: labelToEnum(parsed.data.tone) as never,
        headline: parsed.data.headline,
        subheadline: parsed.data.subheadline,
        cta: parsed.data.cta,
        offer: parsed.data.offer,
        extraInstructions: parsed.data.extraInstructions,
        prompt,
        creativeBrief,
        sourceAssetIds,
        referenceImageCount: referenceFiles.length,
        costUsd,
        status: "failed",
        errorMessage: message,
      },
    });
    return NextResponse.json({ error: message, generation: failed }, { status: 500 });
  } finally {
    if (tempDir) {
      await fsp.rm(tempDir, { recursive: true, force: true });
    }
  }
}
