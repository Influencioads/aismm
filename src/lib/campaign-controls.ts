import { prisma } from "@/lib/prisma";

export async function checkCampaignControl(campaignId: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { id: true, controlStatus: true },
  });
  if (!campaign) return { shouldContinue: false, status: "missing" };

  if (campaign.controlStatus === "paused") {
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: "paused", pausedAt: new Date() },
    });
    return { shouldContinue: false, status: "paused" };
  }

  if (campaign.controlStatus === "stopping") {
    await prisma.campaignCreative.updateMany({
      where: { campaignId, status: { in: ["planned", "failed"] } },
      data: { status: "stopped", errorMessage: "Campaign stopped before this creative was generated." },
    });
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: "stopped", controlStatus: "stopped", stoppedAt: new Date(), generationFinishedAt: new Date() },
    });
    return { shouldContinue: false, status: "stopped" };
  }

  return { shouldContinue: true, status: campaign.controlStatus };
}

export async function finishCampaignRun(campaignId: string) {
  const [remainingFailed, remainingPending, totalCostUsd] = await Promise.all([
    prisma.campaignCreative.count({ where: { campaignId, status: "failed" } }),
    prisma.campaignCreative.count({ where: { campaignId, status: { in: ["planned", "generating", "stopped"] } } }),
    prisma.creativeGeneration.aggregate({
      where: { campaignCreative: { campaignId } },
      _sum: { costUsd: true },
    }),
  ]);

  await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: remainingPending || remainingFailed ? "partial" : "completed",
      controlStatus: "idle",
      generationFinishedAt: new Date(),
      totalCostUsd: totalCostUsd._sum.costUsd || 0,
    },
  });

  return { remainingFailed, remainingPending };
}
