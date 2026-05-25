import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const updateSchema = z.object({
  calendarDate: z.string().optional(),
  offerBucket: z.string().optional(),
  treatmentName: z.string().optional(),
  priceText: z.string().optional(),
  originalPriceText: z.string().optional(),
  discountText: z.string().optional(),
  visualDirection: z.string().optional(),
  platform: z.string().optional(),
  purpose: z.string().optional(),
  dimension: z.enum(["1:1", "4:5", "9:16", "16:9"]).optional(),
  funnelStage: z.string().optional(),
  hookAngle: z.string().optional(),
  headline: z.string().min(1).optional(),
  subheadline: z.string().optional(),
  cta: z.string().optional(),
  offer: z.string().optional(),
  caption: z.string().optional(),
  primaryText: z.string().optional(),
  organicMeta: z.record(z.unknown()).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string; creativeId: string }> }) {
  const params = await context.params;
  await requireUser();
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid campaign creative update." }, { status: 400 });
  }

  const creative = await prisma.campaignCreative.findFirst({
    where: { id: params.creativeId, campaignId: params.id },
  });
  if (!creative) {
    return NextResponse.json({ error: "Campaign creative not found." }, { status: 404 });
  }
  if (creative.status === "completed") {
    return NextResponse.json({ error: "Completed creatives cannot be edited. Retry or create a new campaign row." }, { status: 400 });
  }

  const updated = await prisma.campaignCreative.update({
    where: { id: creative.id },
    data: {
      ...parsed.data,
      calendarDate: parsed.data.calendarDate ? new Date(`${parsed.data.calendarDate}T00:00:00.000Z`) : undefined,
      organicMeta: parsed.data.organicMeta ? (parsed.data.organicMeta as Prisma.InputJsonValue) : undefined,
    },
  });

  return NextResponse.json({ creative: updated });
}
