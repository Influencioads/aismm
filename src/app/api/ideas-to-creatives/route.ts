import fs from "node:fs";
import path from "node:path";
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

const ideasToCreativesSchema = z.object({
  clientId: z.string().min(1),
  idea: z.string().min(5, "Please describe your idea in at least 5 characters."),
  dimension: z.enum(["1:1", "4:5", "9:16", "16:9"]).default("1:1"),
  outputFormat: z.enum(["PNG", "JPG"]).default("PNG"),
  count: z.coerce.number().int().min(1).max(10).default(5),
  selectedAssetIds: z.array(z.string()).optional().default([]),
});

type IdeaCopy = {
  headline: string;
  subheadline: string;
  cta: string;
  caption: string;
  primaryText: string;
  hookAngle: string;
};

async function writeMultipleIdeaCopies(params: {
  idea: string;
  count: number;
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
}): Promise<IdeaCopy[]> {
  const dimensionLabel: Record<string, string> = {
    "1:1": "square 1:1 social creative",
    "4:5": "portrait 4:5 Instagram/Meta feed creative",
    "9:16": "vertical 9:16 story creative",
    "16:9": "landscape 16:9 ad creative",
  };

  const system = [
    "You are a senior social media manager and ad copywriter for an internal agency tool.",
    "Receive a plain-English creative idea and write approved ad/social copy options only.",
    `You must generate exactly ${params.count} distinct copy options. Each option must have a different hook angle, copywriting style, and primary focus to provide high variety.`,
    'Return only JSON as an array of objects. Format: [{"headline": "...", "subheadline": "...", "cta": "...", "caption": "...", "primaryText": "...", "hookAngle": "..."}].',
    "Do not write any markdown fences or explanation. Return only valid JSON array.",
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
    params.learningInsights.length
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
    temperature: 0.7,
    maxTokens: 4096,
    messages: [{ role: "user", content: `Creative idea: "${params.idea}"\n\nWrite exactly ${params.count} distinct copy options now.` }],
  });

  const parsed = parseAiJson<any[]>(raw || "[]");

  if (!Array.isArray(parsed)) {
    throw new Error("AI did not return a JSON array of copy options.");
  }

  return parsed.slice(0, params.count).map((item: any) => ({
    headline: String(item.headline ?? params.idea.slice(0, 60)),
    subheadline: String(item.subheadline ?? ""),
    cta: String(item.cta ?? "Learn More"),
    caption: String(item.caption ?? ""),
    primaryText: String(item.primaryText ?? ""),
    hookAngle: String(item.hookAngle ?? ""),
  }));
}

export async function POST(request: Request) {
  const user = await requireUser();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsedRequest = ideasToCreativesSchema.safeParse(body);
  if (!parsedRequest.success) {
    const message = parsedRequest.error.errors[0]?.message ?? "Invalid request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const { clientId, idea, dimension, outputFormat, count, selectedAssetIds } = parsedRequest.data;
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

  const selectedAssets = await prisma.brandAsset.findMany({
    where: {
      id: { in: selectedAssetIds },
      clientId: client.id,
      mimeType: { startsWith: "image/" },
    },
  });

  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 500 });

  const [ideationRules, learningInsights, platformRules] = await Promise.all([
    getClientIdeationRules(client.id, "BOTH"),
    getRelevantLearningInsights({ industry: client.industry }),
    getPlatformRules(null, null),
  ]);

  let copies: IdeaCopy[] = [];
  try {
    copies = await writeMultipleIdeaCopies({
      idea,
      count,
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

  const costUsd = estimateImageCost(dimension);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

        // Stream initial copywriting variations to the client immediately
        const initialCopiesChunk =
          JSON.stringify({
            status: "copies",
            copies: copies.map((c, idx) => ({
              index: idx,
              headline: c.headline,
              subheadline: c.subheadline,
              cta: c.cta,
              caption: c.caption,
              primaryText: c.primaryText,
              hookAngle: c.hookAngle,
            })),
          }) + "\n";
        controller.enqueue(encoder.encode(initialCopiesChunk));

        for (let i = 0; i < copies.length; i++) {
          const copy = copies[i];
          try {
            // Write GPT prompt for this specific copy option
            const writtenPrompt = await generateGptImagePrompt({
              workflow: "idea",
              sourceBrief: idea,
              aiCopy: copy,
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

            // Prepare reference files (logo + chosen assets)
            const imageInputs = [
              await toFile(fs.createReadStream(logoAsset.filePath), logoAsset.fileName, { type: logoAsset.mimeType }),
            ];
            for (const asset of selectedAssets) {
              if (fs.existsSync(asset.filePath)) {
                imageInputs.push(
                  await toFile(fs.createReadStream(asset.filePath), asset.fileName, { type: asset.mimeType })
                );
              }
            }

            // Edit image
            const response = await openai.images.edit({
              model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
              prompt: writtenPrompt,
              size: openAiSizeForDimension(dimension) as "1024x1024",
              n: 1,
              image: imageInputs,
            } as never);

            const base64 = response.data?.[0]?.b64_json;
            if (!base64) throw new Error("OpenAI did not return an image payload.");

            let imageBuffer: any = Buffer.from(base64, "base64");
            const isJpg = outputFormat === "JPG";
            if (isJpg) {
              imageBuffer = await sharp(imageBuffer).jpeg({ quality: 90 }).toBuffer();
            }

            const saved = await saveImageBuffer(imageBuffer, {
              prefix: `${client.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-idea-to-creative-${i + 1}`,
              extension: isJpg ? "jpg" : "png",
            });

            // Save creative generation to DB
            const generation = await prisma.creativeGeneration.create({
              data: {
                clientId: client.id,
                userId: user.id,
                purpose: "IDEA_TO_IMAGE",
                dimension,
                tone: "PREMIUM",
                headline: copy.headline,
                subheadline: copy.subheadline,
                cta: copy.cta,
                extraInstructions: idea,
                prompt: writtenPrompt,
                creativeBrief: {
                  idea,
                  aiCopy: copy,
                  writtenBy: "ideas-to-creatives",
                  index: i,
                  total: copies.length,
                },
                imageUrl: saved.publicUrl,
                imagePath: saved.filePath,
                sourceAssetIds: [logoAsset.id, ...selectedAssets.map((a) => a.id)],
                referenceImageCount: selectedAssets.length,
                costUsd,
              },
            });

            // Save as generated brand asset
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

            // Send chunk down to the client
            const chunk =
              JSON.stringify({
                index: i,
                status: "success",
                generation: {
                  id: generation.id,
                  downloadUrl: saved.publicUrl,
                  headline: copy.headline,
                  subheadline: copy.subheadline,
                  cta: copy.cta,
                  caption: copy.caption,
                  primaryText: copy.primaryText,
                  hookAngle: copy.hookAngle,
                  writtenPrompt,
                },
              }) + "\n";
            controller.enqueue(encoder.encode(chunk));
          } catch (itemError: any) {
            const chunk =
              JSON.stringify({
                index: i,
                status: "error",
                error: itemError instanceof Error ? itemError.message : String(itemError),
              }) + "\n";
            controller.enqueue(encoder.encode(chunk));
          }
        }
      } catch (err: any) {
        const chunk =
          JSON.stringify({
            status: "error",
            error: err instanceof Error ? err.message : String(err),
          }) + "\n";
        controller.enqueue(encoder.encode(chunk));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
