import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const ruleSchema = z.object({
  category: z.enum(["LOCATION", "PHONE", "ORGANIC_POSTING", "CLAIMS", "LANGUAGE", "CTA", "LOCAL_AREA", "DISCLAIMER", "OTHER"]).default("OTHER"),
  instruction: z.string().min(2),
  required: z.boolean().default(true),
  appliesTo: z.enum(["ORGANIC", "AD", "BOTH"]).default("BOTH"),
  active: z.boolean().default(true),
});

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  await requireUser();
  const rules = await prisma.clientIdeationRule.findMany({
    where: { clientId: params.id },
    orderBy: [{ active: "desc" }, { required: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ rules });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  await requireUser();
  const parsed = ruleSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid ideation rule." }, { status: 400 });
  }
  const client = await prisma.client.findUnique({ where: { id: params.id } });
  if (!client) {
    return NextResponse.json({ error: "Client not found." }, { status: 404 });
  }
  const rule = await prisma.clientIdeationRule.create({
    data: { clientId: params.id, ...parsed.data },
  });
  return NextResponse.json({ rule }, { status: 201 });
}
