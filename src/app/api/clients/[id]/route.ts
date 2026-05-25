import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const clientSchema = z.object({
  name: z.string().min(2),
  industry: z.string().min(2),
  logoUrl: z.string().optional().nullable(),
  brandColors: z.array(z.string()).default([]),
  fonts: z.array(z.string()).default([]),
  guidelinesText: z.string().optional().nullable(),
  memoryInstructions: z.string().optional().nullable(),
});

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  await requireUser();
  const parsed = clientSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid client data." }, { status: 400 });
  }
  const existing = await prisma.client.findUnique({ where: { id: params.id }, select: { logoUrl: true } });
  if (!existing) {
    return NextResponse.json({ error: "Client not found." }, { status: 404 });
  }
  if (!parsed.data.logoUrl && !existing.logoUrl) {
    return NextResponse.json({ error: "Client logo is required before saving." }, { status: 400 });
  }

  const client = await prisma.client.update({
    where: { id: params.id },
    data: { ...parsed.data, logoUrl: parsed.data.logoUrl || existing.logoUrl },
    include: { _count: { select: { assets: true, generations: true } } },
  });
  return NextResponse.json({ client });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  await requireUser();
  await prisma.client.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
