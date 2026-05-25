import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { getClientIdeationRules } from "@/lib/creative-context";
import { buildAiCampaignPlan, getMissingCampaignBrandAssets } from "@/lib/ai-campaign-planner";
import { buildAiOrganicContentCalendar } from "@/lib/ai-organic-calendar-planner";
import { campaignPlanningErrorResponse } from "@/lib/api-errors";
import { buildAdCopyPayload, getGptModel } from "@/lib/ai-workflow";
import { buildCampaignPlan, type CampaignPlanInput } from "@/lib/campaign";
import { buildOrganicContentCalendar } from "@/lib/organic-content-calendar";

const planSchema = z.object({
  mode: z.enum(["campaign", "organic"]).optional().default("campaign"),
  clientId: z.string(),
  prompt: z.string().min(10),
  totalCreatives: z.coerce.number().int().min(1).max(60),
  startDate: z.string().min(10),
  endDate: z.string().optional(),
  objective: z.string().min(2),
  platforms: z.array(z.string()).min(1),
  dimensions: z.array(z.enum(["1:1", "4:5", "9:16", "16:9"])).min(1),
  tone: z.string().min(2),
  complianceNotes: z.string().optional(),
});

const AI_PLANNER_TIMEOUT_MS = 300_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string) {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error(message)), timeoutMs);
    }),
  ]);
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = planSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid campaign planning request." }, { status: 400 });
    }

    const client = await prisma.client.findUnique({ where: { id: parsed.data.clientId } });
    if (!client) {
      return NextResponse.json({ error: "Client not found." }, { status: 404 });
    }
    const latestLogoAsset = await prisma.brandAsset.findFirst({
      where: { clientId: client.id, type: "LOGO" },
      orderBy: { createdAt: "desc" },
    });
    const missingAssets = [
      ...getMissingCampaignBrandAssets(client),
      latestLogoAsset ? null : "Uploaded client logo asset is missing.",
    ].filter(Boolean);
    if (missingAssets.length) {
      return NextResponse.json(
        { error: `Client logo/brand kit missing. Add brand assets before planning. ${missingAssets.join(" ")}` },
        { status: 400 },
      );
    }

    const mode = parsed.data.mode;
    const ideationRules = await getClientIdeationRules(client.id, mode === "organic" ? "ORGANIC" : "BOTH");
    const planInput: CampaignPlanInput = {
      clientName: client.name,
      clientIndustry: client.industry,
      prompt: parsed.data.prompt,
      totalCreatives: parsed.data.totalCreatives,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      objective: parsed.data.objective,
      platforms: parsed.data.platforms,
      dimensions: parsed.data.dimensions,
      tone: parsed.data.tone,
      complianceNotes: parsed.data.complianceNotes,
      ideationRules,
    };
    let planned = mode === "organic" ? buildOrganicContentCalendar(planInput) : buildCampaignPlan(planInput);

    try {
      if (mode === "organic") {
        planned = await withTimeout(
          buildAiOrganicContentCalendar({
              client: {
                name: client.name,
                industry: client.industry,
                logoUrl: client.logoUrl,
                brandColors: client.brandColors,
                fonts: client.fonts,
                guidelinesText: client.guidelinesText,
                memoryInstructions: client.memoryInstructions,
              },
              ...planInput,
            }),
          AI_PLANNER_TIMEOUT_MS,
          "AI organic calendar planner timed out.",
        );
      } else {
        planned = await withTimeout(
          buildAiCampaignPlan({
              client: {
                name: client.name,
                industry: client.industry,
                logoUrl: client.logoUrl,
                brandColors: client.brandColors,
                fonts: client.fonts,
                guidelinesText: client.guidelinesText,
                memoryInstructions: client.memoryInstructions,
              },
              ...planInput,
            }),
          AI_PLANNER_TIMEOUT_MS,
          "AI campaign planner timed out.",
        );
      }
    } catch (plannerError) {
      console.error(`${mode === "organic" ? "AI organic calendar" : "AI campaign"} planner failed`, plannerError);
      throw plannerError;
    }

    const campaign = await prisma.campaign.create({
      data: {
        clientId: client.id,
        userId: user.id,
        title: mode === "organic" ? `${client.name} Organic Content Calendar` : `${client.name} Monthly Campaign`,
        calendarMode: mode,
        originalPrompt: parsed.data.prompt,
        objective: parsed.data.objective,
        tone: parsed.data.tone,
        startDate: new Date(`${parsed.data.startDate}T00:00:00.000Z`),
        endDate: parsed.data.endDate ? new Date(`${parsed.data.endDate}T00:00:00.000Z`) : null,
        totalCreatives: planned.creatives.length,
        strategyPlan: planned.strategy,
        creatives: {
          create: planned.creatives.map((creative) => ({
            sortOrder: creative.sortOrder,
            calendarDate: new Date(`${creative.calendarDate}T00:00:00.000Z`),
            offerBucket: creative.offerBucket,
            treatmentName: creative.treatmentName,
            priceText: creative.priceText,
            originalPriceText: creative.originalPriceText,
            discountText: creative.discountText,
            visualDirection: creative.visualDirection,
            platform: creative.platform,
            purpose: creative.purpose,
            dimension: creative.dimension,
            funnelStage: creative.funnelStage,
            hookAngle: creative.hookAngle,
            headline: creative.headline,
            subheadline: creative.subheadline,
            cta: creative.cta,
            offer: creative.offer,
            caption: creative.caption,
            primaryText: creative.primaryText,
            aiAdCopy: buildAdCopyPayload({
              headline: creative.headline,
              subheadline: creative.subheadline,
              cta: creative.cta,
              caption: creative.caption,
              primaryText: creative.primaryText,
              hookAngle: creative.hookAngle,
            }) as Prisma.InputJsonValue,
            aiWorkflowMeta: {
              copyProvider: "openai",
              copyModel: getGptModel("planning"),
              promptProvider: "openai",
              promptModel: process.env.OPENAI_PROMPT_MODEL || process.env.OPENAI_PLANNER_MODEL || "gpt-4o-mini",
              imageProvider: "openai",
              imageModel: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
            } as Prisma.InputJsonValue,
            organicMeta: "organicMeta" in creative ? (creative.organicMeta as Prisma.InputJsonValue) : undefined,
          })),
        },
      },
    });

    return NextResponse.json({ campaignId: campaign.id });
  } catch (error) {
    console.error("Campaign planning failed", error);
    const response = campaignPlanningErrorResponse(error);
    return NextResponse.json({ error: response.error }, { status: response.status });
  }
}
