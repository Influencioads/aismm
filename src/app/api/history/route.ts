import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function GET(request: Request) {
  await requireUser();
  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("clientId") || undefined;
  const purpose = searchParams.get("purpose") || undefined;
  const date = searchParams.get("date");

  const generations = await prisma.creativeGeneration.findMany({
    where: {
      clientId,
      purpose: purpose as never,
      createdAt: date
        ? {
            gte: new Date(`${date}T00:00:00.000Z`),
            lte: new Date(`${date}T23:59:59.999Z`),
          }
        : undefined,
    },
    include: { client: { select: { name: true, industry: true } }, user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    generations: generations.map((item) => ({
      ...item,
      costUsd: Number(item.costUsd),
      downloadUrl: item.imagePath ? `/api/download?path=${encodeURIComponent(item.imagePath)}` : item.imageUrl,
    })),
  });
}
