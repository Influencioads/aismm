import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { DEFAULT_SMM_ORGANIC_BRIEF } from "@/lib/smm-agent";

const settingsSchema = z.object({
  active: z.boolean().optional(),
  enabled: z.boolean(),
  monthlyQuantity: z.coerce.number().int().min(1).max(60),
  platforms: z.array(z.string().min(1)).min(1),
  dimensions: z.array(z.enum(["1:1", "4:5", "9:16", "16:9"])).min(1),
  carouselSlideCount: z.coerce.number().int().min(3).max(10),
  standingOrganicBrief: z.string().optional().nullable(),
  engagementLeadGoal: z.string().min(2),
});

export async function PATCH(request: Request, context: { params: Promise<{ clientId: string }> }) {
  const params = await context.params;
  try {
    await requireUser();
    const parsed = settingsSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid AI SMM client settings." }, { status: 400 });
    }

    const client = await prisma.client.findUnique({ where: { id: params.clientId } });
    if (!client) {
      return NextResponse.json({ error: "Client not found." }, { status: 404 });
    }

    if (typeof parsed.data.active === "boolean") {
      await prisma.client.update({ where: { id: client.id }, data: { active: parsed.data.active } });
    }

    const setting = await prisma.aiSmmClientSetting.upsert({
      where: { clientId: client.id },
      update: {
        enabled: parsed.data.enabled,
        monthlyQuantity: parsed.data.monthlyQuantity,
        platforms: parsed.data.platforms,
        dimensions: parsed.data.dimensions,
        carouselSlideCount: parsed.data.carouselSlideCount,
        standingOrganicBrief: parsed.data.standingOrganicBrief?.trim() || DEFAULT_SMM_ORGANIC_BRIEF,
        engagementLeadGoal: parsed.data.engagementLeadGoal,
      },
      create: {
        clientId: client.id,
        enabled: parsed.data.enabled,
        monthlyQuantity: parsed.data.monthlyQuantity,
        platforms: parsed.data.platforms,
        dimensions: parsed.data.dimensions,
        carouselSlideCount: parsed.data.carouselSlideCount,
        standingOrganicBrief: parsed.data.standingOrganicBrief?.trim() || DEFAULT_SMM_ORGANIC_BRIEF,
        engagementLeadGoal: parsed.data.engagementLeadGoal,
      },
    });

    return NextResponse.json({ setting });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save AI SMM settings.";
    const status = /unauthorized/i.test(message) ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
