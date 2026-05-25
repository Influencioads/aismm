import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { generateCampaignCreative } from "@/lib/campaign-generation";
import { checkCampaignControl, finishCampaignRun } from "@/lib/campaign-controls";
import { assertSmmRunApproved, generateSmmCampaignAssets } from "@/lib/smm-agent-generation";

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const user = await requireUser();
  const campaign = await prisma.campaign.findUnique({
    where: { id: params.id },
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
  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }
  if (!campaign.client.logoUrl) {
    return NextResponse.json({ error: "Client logo is required before generating campaign creatives." }, { status: 400 });
  }
  if (campaign.aiSmmRunClient?.run) {
    try {
      assertSmmRunApproved(campaign.aiSmmRunClient.run);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Approve the AI SMM agent run before generation.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    const result = await generateSmmCampaignAssets(campaign.id, user.id);
    return NextResponse.json(result);
  }

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: { status: "generating", controlStatus: "idle", generationStartedAt: new Date(), generationFinishedAt: null },
  });

  const results = [];
  for (const creative of campaign.creatives) {
    const control = await checkCampaignControl(campaign.id);
    if (!control.shouldContinue) {
      return NextResponse.json({ results, status: control.status });
    }

    await prisma.campaignCreative.update({
      where: { id: creative.id },
      data: { status: "generating", errorMessage: null },
    });
    try {
      const generated = await generateCampaignCreative(creative, user.id);
      await prisma.campaignCreative.update({
        where: { id: creative.id },
        data: {
          status: "completed",
          creativeGenerationId: generated.generation.id,
          errorMessage: null,
        },
      });
      results.push({ id: creative.id, status: "completed" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Campaign creative generation failed.";
      await prisma.campaignCreative.update({
        where: { id: creative.id },
        data: { status: "failed", errorMessage: message },
      });
      results.push({ id: creative.id, status: "failed", error: message });
    }
  }

  const completed = await prisma.campaignCreative.count({ where: { campaignId: campaign.id, status: "completed" } });
  const failed = await prisma.campaignCreative.count({ where: { campaignId: campaign.id, status: "failed" } });
  await finishCampaignRun(campaign.id);

  return NextResponse.json({ results, completed, failed: Boolean(failed) });
}
