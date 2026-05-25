import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { buildAdCopyPayload, getGptModel } from "./ai-workflow";
import { getClientIdeationRules } from "./creative-context";
import { buildAiOrganicContentCalendar } from "./ai-organic-calendar-planner";
import { buildOrganicContentCalendar, type OrganicContentCalendarPlan } from "./organic-content-calendar";
import type { CampaignPlanInput } from "./campaign";

export const SMM_AGENT_TIME_ZONE = "Asia/Calcutta";
export const DEFAULT_SMM_ORGANIC_BRIEF =
  "Create a monthly organic social media content calendar that grows trust, comments, shares, saves, follower loyalty, and soft leads. Act like a senior social media marketer. Avoid ads, hard selling, heavy branding, corporate poster design, forced CTAs, and unsupported claims.";

export const DEFAULT_SMM_AGENT_SETTINGS = {
  enabled: true,
  monthlyQuantity: 30,
  platforms: ["Instagram", "Facebook"],
  dimensions: ["4:5", "1:1"],
  carouselSlideCount: 5,
  standingOrganicBrief: DEFAULT_SMM_ORGANIC_BRIEF,
  engagementLeadGoal: "Community growth, trust, engagement, and soft leads",
};

export type SmmAssetFormat = "single_image" | "carousel";

export type SmmClientReadinessClient = {
  active?: boolean | null;
  logoUrl?: string | null;
  brandColors?: string[] | null;
  fonts?: string[] | null;
  guidelinesText?: string | null;
};

export type SmmClientSettingsInput = {
  enabled?: boolean;
  monthlyQuantity?: number;
  platforms?: string[];
  dimensions?: string[];
  carouselSlideCount?: number;
  standingOrganicBrief?: string | null;
  engagementLeadGoal?: string | null;
} | null | undefined;

export type SmmFormatAllocation = {
  singleImageCount: number;
  carouselCount: number;
  formats: SmmAssetFormat[];
};

function padMonth(month: number) {
  return String(month).padStart(2, "0");
}

function getZonedYearMonth(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SMM_AGENT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  return { year, month };
}

export function getNextSmmContentMonth(now = new Date()) {
  const zoned = getZonedYearMonth(now);
  const nextMonth = zoned.month === 12 ? 1 : zoned.month + 1;
  const nextYear = zoned.month === 12 ? zoned.year + 1 : zoned.year;
  return `${nextYear}-${padMonth(nextMonth)}`;
}

export function firstDayOfContentMonth(contentMonth: string) {
  return `${contentMonth}-01`;
}

export function resolveSmmClientSettings(settings: SmmClientSettingsInput) {
  return {
    ...DEFAULT_SMM_AGENT_SETTINGS,
    ...settings,
    platforms: settings?.platforms?.length ? settings.platforms : DEFAULT_SMM_AGENT_SETTINGS.platforms,
    dimensions: settings?.dimensions?.length ? settings.dimensions : DEFAULT_SMM_AGENT_SETTINGS.dimensions,
    standingOrganicBrief: settings?.standingOrganicBrief?.trim() || DEFAULT_SMM_ORGANIC_BRIEF,
    engagementLeadGoal: settings?.engagementLeadGoal?.trim() || DEFAULT_SMM_AGENT_SETTINGS.engagementLeadGoal,
  };
}

export function isSmmClientReady(client: SmmClientReadinessClient, hasLogoAsset: boolean) {
  const reasons = [
    client.active === false ? "Client is inactive." : null,
    client.logoUrl ? null : "Client logo URL is missing.",
    hasLogoAsset ? null : "Uploaded client logo asset is missing.",
    client.brandColors?.length ? null : "Brand colors are missing.",
    client.fonts?.length ? null : "Brand fonts are missing.",
    client.guidelinesText?.trim() ? null : "Brand guidelines are missing.",
  ].filter(Boolean) as string[];

  return { ready: reasons.length === 0, reasons };
}

export function allocateSmmContentFormats(totalCreatives: number): SmmFormatAllocation {
  const total = Math.max(1, Math.min(60, Math.round(totalCreatives || DEFAULT_SMM_AGENT_SETTINGS.monthlyQuantity)));
  const carouselCount = Math.max(0, Math.min(total, Math.round(total * 0.2)));
  const carouselPositions = new Set<number>();
  const interval = carouselCount ? total / carouselCount : 0;

  for (let index = 0; index < carouselCount; index += 1) {
    let position = Math.min(total - 1, Math.max(0, Math.round(interval * (index + 1)) - 1));
    while (carouselPositions.has(position) && position > 0) position -= 1;
    while (carouselPositions.has(position) && position < total - 1) position += 1;
    carouselPositions.add(position);
  }

  const formats = Array.from({ length: total }, (_, index) =>
    carouselPositions.has(index) ? "carousel" : "single_image",
  ) as SmmAssetFormat[];

  return {
    singleImageCount: formats.filter((format) => format === "single_image").length,
    carouselCount: formats.filter((format) => format === "carousel").length,
    formats,
  };
}

export function applySmmAssetFormats(
  plan: OrganicContentCalendarPlan,
  settings: Pick<ReturnType<typeof resolveSmmClientSettings>, "monthlyQuantity" | "carouselSlideCount">,
) {
  const allocation = allocateSmmContentFormats(settings.monthlyQuantity);
  return {
    ...plan,
    creatives: plan.creatives.slice(0, allocation.formats.length).map((creative, index) => {
      const assetFormat = allocation.formats[index] || "single_image";
      return {
        ...creative,
        assetFormat,
        carouselSlideCount: assetFormat === "carousel" ? settings.carouselSlideCount : undefined,
        carouselPlan: undefined,
        organicMeta: {
          ...creative.organicMeta,
          formatRecommendation: assetFormat === "carousel" ? "carousel" : creative.organicMeta.formatRecommendation,
        },
      };
    }),
  } satisfies OrganicContentCalendarPlan;
}

export function buildSmmAgentWorkflowMeta() {
  return {
    plannerProvider: "openai",
    plannerModel: getGptModel("planning"),
    promptProvider: "openai",
    promptModel: process.env.OPENAI_PROMPT_MODEL || process.env.OPENAI_PLANNER_MODEL || "gpt-4o-mini",
    imageProvider: "openai",
    imageModel: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
  };
}

export function buildSmmFormatInstructions(allocation: SmmFormatAllocation, carouselSlideCount: number) {
  return [
    `The monthly calendar must contain ${allocation.singleImageCount} single-image posts and ${allocation.carouselCount} carousel posts.`,
    "Rows marked `single_image` require one still image after approval.",
    `Rows marked \`carousel\` require a planned carousel structure with exactly ${carouselSlideCount} slides before approval.`,
    "For carousel rows, return `carouselPlan` with slide copy, design instructions, visual composition, typography, color usage, icon suggestions, image prompt direction, and transition idea.",
    "The AI will write final image-generation prompts later; it should plan the creative structure only.",
  ].join(" ");
}

function plannedStatusFromCounts(counts: { planned: number; failed: number; skipped: number }) {
  if (counts.planned > 0 && counts.failed === 0) return "planned";
  if (counts.planned > 0) return "partial";
  if (counts.skipped > 0 || counts.failed > 0) return "failed";
  return "planned";
}

type MonthlyRunClient = Awaited<ReturnType<typeof prisma.client.findMany>>[number] & {
  aiSmmSetting?: SmmClientSettingsInput;
  assets?: Array<{ id: string }>;
};

export async function createMonthlySmmAgentRun(params: {
  contentMonth?: string;
  scheduledFor?: Date;
  createdByUserId?: string | null;
}) {
  const contentMonth = params.contentMonth || getNextSmmContentMonth(params.scheduledFor || new Date());
  const existing = await prisma.aiSmmAgentRun.findUnique({
    where: { contentMonth },
    include: {
      clients: { include: { client: true, campaign: { include: { creatives: true } } }, orderBy: { createdAt: "asc" } },
    },
  });
  if (existing) return existing;

  const run = await prisma.aiSmmAgentRun.create({
    data: {
      contentMonth,
      scheduledFor: params.scheduledFor || new Date(),
      createdByUserId: params.createdByUserId || undefined,
      workflowMeta: buildSmmAgentWorkflowMeta() as Prisma.InputJsonValue,
    },
  });

  const clients = (await prisma.client.findMany({
    include: {
      aiSmmSetting: true,
      assets: { where: { type: "LOGO" }, orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { name: "asc" },
  })) as MonthlyRunClient[];

  const counts = { planned: 0, failed: 0, skipped: 0 };

  for (const client of clients) {
    const settings = resolveSmmClientSettings(client.aiSmmSetting);
    const allocation = allocateSmmContentFormats(settings.monthlyQuantity);
    const settingsSnapshot = {
      ...settings,
      contentMonth,
      allocation,
      workflow: buildSmmAgentWorkflowMeta(),
    };

    if (!settings.enabled) {
      counts.skipped += 1;
      await prisma.aiSmmRunClient.create({
        data: {
          runId: run.id,
          clientId: client.id,
          status: "skipped",
          skippedReason: "AI SMM agent is disabled for this client.",
          settingsSnapshot: settingsSnapshot as Prisma.InputJsonValue,
          singleImageCount: 0,
          carouselCount: 0,
          carouselSlideCount: settings.carouselSlideCount,
        },
      });
      continue;
    }

    const readiness = isSmmClientReady(client, Boolean(client.assets?.length));
    if (!readiness.ready) {
      counts.skipped += 1;
      await prisma.aiSmmRunClient.create({
        data: {
          runId: run.id,
          clientId: client.id,
          status: "skipped",
          skippedReason: readiness.reasons.join(" "),
          settingsSnapshot: settingsSnapshot as Prisma.InputJsonValue,
          singleImageCount: 0,
          carouselCount: 0,
          carouselSlideCount: settings.carouselSlideCount,
        },
      });
      continue;
    }

    try {
      const ideationRules = await getClientIdeationRules(client.id, "ORGANIC");
      const planInput: CampaignPlanInput = {
        clientName: client.name,
        clientIndustry: client.industry,
        prompt: settings.standingOrganicBrief,
        totalCreatives: settings.monthlyQuantity,
        startDate: firstDayOfContentMonth(contentMonth),
        objective: settings.engagementLeadGoal,
        platforms: settings.platforms,
        dimensions: settings.dimensions as Array<"1:1" | "4:5" | "9:16" | "16:9">,
        tone: "Creator Native",
        complianceNotes:
          "Never sound like an advertisement. Avoid hard CTAs, sales banners, heavy logos, excessive branding, unsupported claims, and forced product mentions.",
        ideationRules,
      };
      const fallback = applySmmAssetFormats(buildOrganicContentCalendar(planInput), settings);
      const planned = await buildAiOrganicContentCalendar({
        ...planInput,
        client: {
          name: client.name,
          industry: client.industry,
          logoUrl: client.logoUrl,
          brandColors: client.brandColors,
          fonts: client.fonts,
          guidelinesText: client.guidelinesText,
          memoryInstructions: client.memoryInstructions,
        },
        fallback,
        formatMixInstructions: buildSmmFormatInstructions(allocation, settings.carouselSlideCount),
      });

      const campaign = await prisma.campaign.create({
        data: {
          clientId: client.id,
          userId: params.createdByUserId || undefined,
          title: `${client.name} AI SMM Calendar ${contentMonth}`,
          calendarMode: "organic",
          originalPrompt: settings.standingOrganicBrief,
          objective: settings.engagementLeadGoal,
          tone: "Creator Native",
          startDate: new Date(`${firstDayOfContentMonth(contentMonth)}T00:00:00.000Z`),
          endDate: null,
          totalCreatives: planned.creatives.length,
          status: "planned",
          strategyPlan: {
            ...planned.strategy,
            smmAgent: {
              contentMonth,
              allocation,
              workflow: buildSmmAgentWorkflowMeta(),
              approvalRequiredBeforeGeneration: true,
            },
          } as Prisma.InputJsonValue,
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
              aiWorkflowMeta: buildSmmAgentWorkflowMeta() as Prisma.InputJsonValue,
              organicMeta: creative.organicMeta as Prisma.InputJsonValue,
              assetFormat: creative.assetFormat || "single_image",
              carouselSlideCount: creative.assetFormat === "carousel" ? creative.carouselSlideCount || settings.carouselSlideCount : null,
              carouselPlan: creative.assetFormat === "carousel" ? (creative.carouselPlan as Prisma.InputJsonValue) : undefined,
            })),
          },
        },
      });

      counts.planned += 1;
      await prisma.aiSmmRunClient.create({
        data: {
          runId: run.id,
          clientId: client.id,
          campaignId: campaign.id,
          status: "planned",
          settingsSnapshot: settingsSnapshot as Prisma.InputJsonValue,
          singleImageCount: allocation.singleImageCount,
          carouselCount: allocation.carouselCount,
          carouselSlideCount: settings.carouselSlideCount,
        },
      });
    } catch (error) {
      counts.failed += 1;
      await prisma.aiSmmRunClient.create({
        data: {
          runId: run.id,
          clientId: client.id,
          status: "failed",
          skippedReason: error instanceof Error ? error.message : "AI planning failed for this client.",
          settingsSnapshot: settingsSnapshot as Prisma.InputJsonValue,
          singleImageCount: allocation.singleImageCount,
          carouselCount: allocation.carouselCount,
          carouselSlideCount: settings.carouselSlideCount,
        },
      });
    }
  }

  await prisma.aiSmmAgentRun.update({
    where: { id: run.id },
    data: { status: plannedStatusFromCounts(counts) },
  });

  return prisma.aiSmmAgentRun.findUniqueOrThrow({
    where: { id: run.id },
    include: {
      clients: { include: { client: true, campaign: { include: { creatives: true } } }, orderBy: { createdAt: "asc" } },
    },
  });
}
