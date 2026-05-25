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
    include: { aiSmmRunClient: { include: { run: true } } },
  });
  if (campaign?.aiSmmRunClient?.run) {
    try {
      assertSmmRunApproved(campaign.aiSmmRunClient.run);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Approve the AI SMM agent run before retrying generation.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    const result = await generateSmmCampaignAssets(params.id, user.id);
    return NextResponse.json(result);
  }
  const creatives = await prisma.campaignCreative.findMany({
    where: { campaignId: params.id, status: "failed" },
    orderBy: { sortOrder: "asc" },
    include: { campaign: { include: { client: true } } },
  });
  if (!creatives.length) {
    return NextResponse.json({ results: [], message: "No failed creatives to retry." });
  }

  const results = [];
  await prisma.campaign.update({
    where: { id: params.id },
    data: { status: "generating", controlStatus: "idle", generationStartedAt: new Date(), generationFinishedAt: null },
  });
  for (const creative of creatives) {
    const control = await checkCampaignControl(params.id);
    if (!control.shouldContinue) {
      return NextResponse.json({ results, status: control.status });
    }

    await prisma.campaignCreative.update({ where: { id: creative.id }, data: { status: "generating", errorMessage: null } });
    try {
      const generated = await generateCampaignCreative(creative, user.id);
      await prisma.campaignCreative.update({
        where: { id: creative.id },
        data: { status: "completed", creativeGenerationId: generated.generation.id, errorMessage: null },
      });
      results.push({ id: creative.id, status: "completed" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Retry failed.";
      await prisma.campaignCreative.update({ where: { id: creative.id }, data: { status: "failed", errorMessage: message } });
      results.push({ id: creative.id, status: "failed", error: message });
    }
  }

  await finishCampaignRun(params.id);

  return NextResponse.json({ results });
}
