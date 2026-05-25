import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  await requireUser();
  const campaign = await prisma.campaign.findUnique({
    where: { id: params.id },
    include: {
      client: true,
      creatives: { include: { creativeGeneration: true }, orderBy: { sortOrder: "asc" } },
    },
  });
  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }
  return NextResponse.json({ campaign });
}
