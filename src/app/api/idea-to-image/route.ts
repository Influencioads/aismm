import fs from "node:fs";
import OpenAI from "openai";
import { toFile } from "openai/uploads";
import { NextResponse } from "next/server";
import { z } from "zod";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { getClientIdeationRules, getPlatformRules, getRelevantLearningInsights } from "@/lib/creative-context";
import { estimateImageCost, openAiSizeForDimension } from "@/lib/creative";
import { requireUser } from "@/lib/session";
import { saveImageBuffer } from "@/lib/storage";
import { BRAND_CONSISTENCY_POLICY } from "@/lib/brand-consistency";
import { CREATIVE_ORIGINALITY_POLICY } from "@/lib/creative-originality";
import { generateGptImagePrompt, generateStrategy, getGptModel, parseAiJson } from "@/lib/ai-workflow";

const ideaSchema = z.object({
  clientId: z.string().min(1),
  idea: z.string().min(5, "Please describe your idea in at least 5 characters."),
  dimension: z.enum(["1:1", "4:5", "9:16", "16:9"]).default("1:1"),
  outputFormat: z.enum(["PNG", "JPG"]).default("PNG"),
});

type IdeaCopy = {
  headline: string;
  subheadline: string;
  cta: string;
  caption: string;
  primaryText: string;
  hookAngle: string;
};

async function writeIdeaCopy(params: {
  idea: string;
  clientName: string;
  industry: string;
  brandColors: string[];
  fonts: string[];
  brandGuidelines: string | null | undefined;
  memoryInstructions: string | null | undefined;
  dimension: string;
  ideationRules: Array<{ category: string; instruction: string; required: boolean; appliesTo: string }>;
  learningInsights: Array<{ source: string; visualRules: string[]; promptRules: string[]; mistakes: string[] }>;
  platformRules: string[];
}): Promise<IdeaCopy> {
  const dimensionLabel: Record<string, string> = {
    "1:1": "square 1:1 social creative",
    "4:5": "portrait 4:5 Instagram feed creative",
    "9:16": "vertical 9:16 story creative",
    "16:9": "landscape 16:9 ad creative",
  };

  const system = [
    "You are a senior social media manager and ad copywriter for an internal agency tool.",
    "Receive a plain-English creative idea and write approved ad/social copy only.",
    'Return only JSON with keys: "headline", "subheadline", "cta", "caption", "primaryText", "hookAngle".',
    "Do not write the image prompt. GPT will write the final image prompt later.",
    "Headline max 8 words. Subheadline max 12 words. CTA max 4 words.",
    `Design context: ${dimensionLabel[params.dimension] ?? params.dimension}.`,
    `Client: ${params.clientName}. Industry: ${params.industry}.`,
    `Use only client brand colors: ${params.brandColors.join(", ") || "client brand colors"}.`,
    `Use only client font style: ${params.fonts.join(", ") || "client brand fonts"}.`,
    params.brandGuidelines ? `Brand guidelines: ${params.brandGuidelines}` : null,
    params.memoryInstructions ? `Persistent client memory: ${params.memoryInstructions}` : null,
    params.ideationRules.length
      ? `Ideation rules: ${params.ideationRules.map((rule) => `${rule.required ? "REQUIRED" : "Preferred"} (${rule.category}): ${rule.instruction}`).join(" | ")}`
      : null,
    params.ideationRules.length
      ? `Learned creative standards: ${params.learningInsights.map((item) => `Visual: ${item.visualRules.join("; ")}. Prompt: ${item.promptRules.join("; ")}. Avoid: ${item.mistakes.join("; ")}`).join(" /// ")}`
      : null,
    params.platformRules.length ? `Platform rules: ${params.platformRules.join(" | ")}` : null,
    BRAND_CONSISTENCY_POLICY,
    CREATIVE_ORIGINALITY_POLICY,
  ]
    .filter(Boolean)
    .join("\n");

  const raw = await generateStrategy({
    system,
    temperature: 0.55,
    maxTokens: 2048,
    messages: [{ role: "user", content: `Creative idea: "${params.idea}"\n\nWrite the copy elements now.` }],
  });
  const parsed = parseAiJson<Record<string, unknown>>(raw || "{}");

  return {
    headline: String(parsed.headline ?? params.idea.slice(0, 60)),
    subheadline: String(parsed.subheadline ?? ""),
    cta: String(parsed.cta ?? "Learn More"),
    caption: String(parsed.caption ?? ""),
    primaryText: String(parsed.primaryText ?? ""),
    hookAngle: String(parsed.hookAngle ?? ""),
  };
}

export async function POST(request: Request) {
  const user = await requireUser();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = ideaSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.errors[0]?.message ?? "Invalid request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const { clientId, idea, dimension, outputFormat } = parsed.data;
  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) return NextResponse.json({ error: "Client not found." }, { status: 404 });
  if (!client.logoUrl) return NextResponse.json({ error: "This client needs a logo before generating creatives." }, { status: 400 });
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
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 500 });

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const costUsd = estimateImageCost(dimension);
  const [ideationRules, learningInsights, platformRules] = await Promise.all([
    getClientIdeationRules(client.id, "BOTH"),
    getRelevantLearningInsights({ industry: client.industry }),
    getPlatformRules(null, null),
  ]);

  let aiCopy: IdeaCopy;
  let writtenPrompt = "";
  try {
    aiCopy = await writeIdeaCopy({
      idea,
      clientName: client.name,
      industry: client.industry,
      brandColors: client.brandColors,
      fonts: client.fonts,
      brandGuidelines: client.guidelinesText,
      memoryInstructions: client.memoryInstructions,
      dimension,
      ideationRules,
      learningInsights,
      platformRules,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI copy writing failed.";
    return NextResponse.json({ error: `AI copywriter failed: ${message}` }, { status: 500 });
  }

  try {
    writtenPrompt = await generateGptImagePrompt({
      workflow: "idea",
      sourceBrief: idea,
      aiCopy,
      client: {
        name: client.name,
        industry: client.industry,
        brandColors: client.brandColors,
        fonts: client.fonts,
        guidelinesText: client.guidelinesText,
        memoryInstructions: client.memoryInstructions,
      },
      dimension,
      purpose: "Idea to Image",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "GPT prompt writing failed.";
    return NextResponse.json({ error: `GPT prompt writer failed: ${message}` }, { status: 500 });
  }

  try {
    const response = await openai.images.edit({
      model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
      prompt: writtenPrompt,
      size: openAiSizeForDimension(dimension) as "1024x1024",
      n: 1,
      image: [await toFile(fs.createReadStream(logoAsset.filePath), logoAsset.fileName, { type: logoAsset.mimeType })],
    } as never);

    const base64 = response.data?.[0]?.b64_json;
    if (!base64) throw new Error("OpenAI did not return an image payload.");

    let imageBuffer: any = Buffer.from(base64, "base64");
    const isJpg = outputFormat === "JPG";
    if (isJpg) imageBuffer = await sharp(imageBuffer).jpeg({ quality: 90 }).toBuffer();

    const saved = await saveImageBuffer(imageBuffer, {
      prefix: `${client.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-idea`,
      extension: isJpg ? "jpg" : "png",
    });

    const generation = await prisma.creativeGeneration.create({
      data: {
        clientId: client.id,
        userId: user.id,
        purpose: "IDEA_TO_IMAGE",
        dimension,
        tone: "PREMIUM",
        headline: aiCopy.headline,
        subheadline: aiCopy.subheadline,
        cta: aiCopy.cta,
        extraInstructions: idea,
        prompt: writtenPrompt,
        creativeBrief: {
          idea,
          aiCopy,
          writtenBy: "gpt",
          copyProvider: "openai",
          copyModel: getGptModel("planning"),
          promptProvider: "openai",
          promptModel: process.env.OPENAI_PROMPT_MODEL || process.env.OPENAI_PLANNER_MODEL || "gpt-4o-mini",
        },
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

    return NextResponse.json({
      generation: { ...generation, costUsd, downloadUrl: saved.publicUrl },
      aiCopy,
      writtenPrompt,
      headline: aiCopy.headline,
      subheadline: aiCopy.subheadline,
      cta: aiCopy.cta,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Generation failed.";
    await prisma.creativeGeneration.create({
      data: {
        clientId: client.id,
        userId: user.id,
        purpose: "IDEA_TO_IMAGE",
        dimension,
        tone: "PREMIUM",
        headline: aiCopy.headline,
        subheadline: aiCopy.subheadline,
        cta: aiCopy.cta,
        extraInstructions: idea,
        prompt: writtenPrompt,
        creativeBrief: { idea, aiCopy, writtenBy: "gpt" },
        sourceAssetIds: [logoAsset.id],
        referenceImageCount: 0,
        costUsd,
        status: "failed",
        errorMessage: message,
      },
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
