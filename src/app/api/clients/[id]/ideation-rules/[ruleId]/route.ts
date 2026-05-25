import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const updateSchema = z.object({
  category: z.enum(["LOCATION", "PHONE", "ORGANIC_POSTING", "CLAIMS", "LANGUAGE", "CTA", "LOCAL_AREA", "DISCLAIMER", "OTHER"]).optional(),
  instruction: z.string().min(2).optional(),
  required: z.boolean().optional(),
  appliesTo: z.enum(["ORGANIC", "AD", "BOTH"]).optional(),
  active: z.boolean().optional(),
});

export async function PUT(request: Request, context: { params: Promise<{ id: string; ruleId: string }> }) {
  const params = await context.params;
  await requireUser();
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid ideation rule update." }, { status: 400 });
  }
  const rule = await prisma.clientIdeationRule.findFirst({ where: { id: params.ruleId, clientId: params.id } });
  if (!rule) {
    return NextResponse.json({ error: "Rule not found." }, { status: 404 });
  }
  const updated = await prisma.clientIdeationRule.update({ where: { id: rule.id }, data: parsed.data });
  return NextResponse.json({ rule: updated });
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string; ruleId: string }> }) {
  const params = await context.params;
  await requireUser();
  const rule = await prisma.clientIdeationRule.findFirst({ where: { id: params.ruleId, clientId: params.id } });
  if (!rule) {
    return NextResponse.json({ error: "Rule not found." }, { status: 404 });
  }
  await prisma.clientIdeationRule.delete({ where: { id: rule.id } });
  return NextResponse.json({ ok: true });
}
