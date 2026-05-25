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

export async function GET() {
  await requireUser();
  const clients = await prisma.client.findMany({
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { assets: true, generations: true } } },
  });
  return NextResponse.json({ clients });
}

export async function POST(request: Request) {
  await requireUser();
  const parsed = clientSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid client data." }, { status: 400 });
  }
  if (!parsed.data.logoUrl) {
    return NextResponse.json({ error: "Client logo is required. Use the logo upload client creation endpoint." }, { status: 400 });
  }

  const client = await prisma.client.create({ data: parsed.data });
  return NextResponse.json({ client }, { status: 201 });
}
