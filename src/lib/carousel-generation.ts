import fs from "node:fs";
import OpenAI from "openai";
import { toFile } from "openai/uploads";
import { prisma } from "@/lib/prisma";
import { getClientIdeationRules, getPlatformRules } from "@/lib/creative-context";
import { saveBase64Image } from "@/lib/storage";
import { BRAND_CONSISTENCY_NEGATIVE_PROMPTS } from "@/lib/brand-consistency";
import { estimateImageCost } from "./creative";
import { CREATIVE_ORIGINALITY_POLICY, ORIGINALITY_NEGATIVE_PROMPTS } from "./creative-originality";
import { generateGptImagePrompt, generateStrategy, parseAiJson } from "./ai-workflow";
import {
  buildCarouselPrompt,
  validateCarouselPlan,
  carouselPlanSchema,
  type CarouselInput,
  type CarouselPlan
} from "./carousel";

export async function generateCarouselBatch(params: {
  clientId: string;
  userId: string;
  platform: string;
  slideCount: number;
  topic: string;
  contentType: string;
  toneStyle: string;
}) {
  const client = await prisma.client.findUnique({ where: { id: params.clientId } });
  if (!client) throw new Error("Client not found.");
  if (!client.brandColors.length || !client.fonts.length) {
    throw new Error("Client brand colors and fonts are required before generating a carousel.");
  }

  const logoAsset = await prisma.brandAsset.findFirst({
    where: { clientId: client.id, type: "LOGO", mimeType: { startsWith: "image/" } },
    orderBy: { createdAt: "desc" },
  });

  const ideationRules = await getClientIdeationRules(client.id, "ORGANIC");
  const platformRules = await getPlatformRules(params.platform, "Carousel");

  const promptInput: CarouselInput = {
    client: {
      id: client.id,
      name: client.name,
      industry: client.industry,
      logoUrl: client.logoUrl,
      brandColors: client.brandColors,
      fonts: client.fonts,
      guidelinesText: client.guidelinesText,
      memoryInstructions: client.memoryInstructions,
    },
    platform: params.platform,
    slideCount: params.slideCount,
    topic: params.topic,
    contentType: params.contentType,
    toneStyle: params.toneStyle,
    ideationRules,
    platformRules,
  };

  const { system, user } = buildCarouselPrompt(promptInput);

  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  
  // Call GPT planner to generate the carousel JSON
  let content = "";
  let plan: CarouselPlan | null = null;
  let attempts = 0;
  const maxAttempts = 3;
  let errors: string[] = [];

  while (attempts < maxAttempts) {
    attempts++;
    try {
      const messages: { role: "system" | "user", content: string }[] = [
        { role: "system", content: system },
        { role: "user", content: user },
      ];
      if (errors.length) {
        messages.push({
          role: "user",
          content: `Repair the previous output. Fix these validation errors: ${errors.join(" | ")}. Return only corrected JSON.`,
        });
      }

      content = await generateStrategy({
        system,
        messages: messages
          .filter((message) => message.role !== "system")
          .map((message) => ({ role: "user" as const, content: message.content })),
        temperature: 0.4,
        maxTokens: 8192,
      });

      if (!content) throw new Error("AI returned empty response");

      const parsed = parseAiJson<unknown>(content);
      plan = carouselPlanSchema.parse(parsed) as CarouselPlan;

      // Validate
      errors = validateCarouselPlan(plan, { client, toneStyle: params.toneStyle, slideCount: params.slideCount });
      if (!errors.length) break; // Passed validation
    } catch (err) {
      console.warn(`Carousel generation attempt ${attempts} failed:`, err);
      errors = [err instanceof Error ? err.message : "JSON parsing failed."];
    }
  }

  if (!plan) {
    throw new Error(`Failed to generate a valid carousel structure: ${errors.join(" | ")}`);
  }

  const slidesWithGptPrompts = [];
  for (const slide of plan.slides) {
    const imagePrompt = await generateGptImagePrompt({
      workflow: "carousel",
      sourceBrief: params.topic,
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
      dimension: params.platform,
      platform: params.platform,
      purpose: "Carousel Slide",
      visualDirection: slide.visualComposition,
    });
    slidesWithGptPrompts.push({ ...slide, imagePrompt });
  }
  plan = { ...plan, slides: slidesWithGptPrompts };

  // Create Carousel Batch in DB
  const batch = await prisma.carouselBatch.create({
    data: {
      clientId: client.id,
      userId: params.userId,
      topic: params.topic,
      platform: params.platform,
      slideCount: params.slideCount,
      contentType: params.contentType,
      toneStyle: params.toneStyle,
      status: "generating",
      slides: {
        create: plan.slides.map((slide) => ({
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

  // Slide Image Generation Loop
  const results = [];
  let logoStreamFile = null;
  if (logoAsset && fs.existsSync(logoAsset.filePath)) {
    logoStreamFile = logoAsset;
  }

  for (const slide of batch.slides) {
    await prisma.carouselSlide.update({ where: { id: slide.id }, data: { status: "generating" } });
    try {
      let response;
      const slideImagePrompt = [
        "Role: senior graphic designer and content strategist.",
        CREATIVE_ORIGINALITY_POLICY,
        "",
        "Client brand kit:",
        `Client name: ${client.name}. Industry: ${client.industry}`,
        `Allowed brand colors: ${client.brandColors.join(", ")}`,
        `Allowed fonts: ${client.fonts.join(", ")}`,
        "",
        "Slide Content & Layout direction:",
        `Slide: ${slide.slideTitle}`,
        `Slide copy: ${slide.mainCopy}`,
        `Design instructions: ${slide.designInstructions}`,
        `Visual composition: ${slide.visualComposition}`,
        `Color usage: ${slide.colorUsage}`,
        `Image generation prompt: ${slide.imagePrompt}`,
        "",
        "Negative prompt:",
        ORIGINALITY_NEGATIVE_PROMPTS,
        BRAND_CONSISTENCY_NEGATIVE_PROMPTS
      ].join("\n");

      function openAiSizeForPlatform(platform: string): "1024x1024" | "1024x1536" | "1536x1024" {
        const norm = platform.toLowerCase();
        if (norm.includes("twitter") || norm.includes("x")) {
          return "1536x1024";
        }
        if (norm.includes("linkedin")) {
          return "1024x1536";
        }
        return "1024x1024";
      }

      const size = openAiSizeForPlatform(params.platform);

      const imageModel = process.env.OPENAI_IMAGE_MODEL || "gpt-image-2";
      if (logoStreamFile) {
        // Edit with logo overlay
        response = await openai.images.edit({
          model: imageModel,
          prompt: slideImagePrompt,
          size: size,
          n: 1,
          image: [await toFile(fs.createReadStream(logoStreamFile.filePath), logoStreamFile.fileName, { type: logoStreamFile.mimeType })],
        } as never);
      } else {
        // Generate without logo — always use gpt-image-2 and request b64_json
        response = await openai.images.generate({
          model: imageModel,
          prompt: slideImagePrompt,
          size: size,
          n: 1,
          response_format: "b64_json",
        } as never);
      }

      const prefix = `${client.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-slide-${slide.sortOrder}`;
      let saved;
      const rawPayload = response.data?.[0]?.b64_json;
      const rawUrl = response.data?.[0]?.url;

      if (rawPayload) {
        // Pure base64 — strip data URI prefix if present
        const cleanBase64 = rawPayload.startsWith("data:")
          ? rawPayload.split(",")[1] ?? rawPayload
          : rawPayload;
        saved = await saveBase64Image(cleanBase64, prefix);
      } else if (rawUrl) {
        // Remote URL — fetch and save as buffer
        const res = await fetch(rawUrl);
        if (!res.ok) throw new Error(`Image fetch failed: ${res.status}`);
        const arrayBuffer = await res.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        saved = await saveBase64Image(buffer.toString("base64"), prefix);
      } else {
        throw new Error("Image payload missing from OpenAI response.");
      }

      await prisma.carouselSlide.update({
        where: { id: slide.id },
        data: {
          status: "completed",
          imageUrl: saved.publicUrl,
          imagePath: saved.filePath,
          costUsd: estimateImageCost(size === "1024x1536" ? "4:5" : size === "1536x1024" ? "16:9" : "1:1"),
          errorMessage: null,
        },
      });

      // Save to client assets library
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

      results.push({ id: slide.id, status: "completed", imageUrl: saved.publicUrl });
    } catch (error) {
      console.error(`Slide ${slide.sortOrder} generation failed`, error);
      const message = error instanceof Error ? error.message : "Slide generation failed.";
      await prisma.carouselSlide.update({
        where: { id: slide.id },
        data: { status: "failed", errorMessage: message },
      });
      results.push({ id: slide.id, status: "failed", error: message });
    }
  }

  // Update batch final status
  const failedCount = await prisma.carouselSlide.count({ where: { batchId: batch.id, status: "failed" } });
  const completedBatch = await prisma.carouselBatch.update({
    where: { id: batch.id },
    data: {
      status: failedCount ? "completed_with_errors" : "completed",
    },
    include: { client: true, slides: { orderBy: { sortOrder: "asc" } } },
  });

  return { batch: completedBatch, results };
}
