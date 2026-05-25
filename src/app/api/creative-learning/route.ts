import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function GET() {
  await requireUser();
  const assets = await prisma.creativeLearningAsset.findMany({
    include: { insights: { orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    assets: assets.map((asset) => ({
      ...asset,
      url: `/api/download?path=${encodeURIComponent(asset.filePath)}`,
    })),
  });
}
