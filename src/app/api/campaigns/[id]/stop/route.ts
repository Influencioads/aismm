import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  await requireUser();
  const campaign = await prisma.campaign.findUnique({ where: { id: params.id } });
  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }

  await prisma.campaignCreative.updateMany({
    where: { campaignId: params.id, status: { in: ["planned", "failed"] } },
    data: { status: "stopped", errorMessage: "Campaign stopped before this creative was generated." },
  });
  await prisma.campaign.update({
    where: { id: params.id },
    data: { status: "stopped", controlStatus: "stopping", stoppedAt: new Date() },
  });

  return NextResponse.json({ ok: true, status: "stopping" });
}
