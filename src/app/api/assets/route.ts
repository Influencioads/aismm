import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function GET(request: Request) {
  await requireUser();
  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("clientId") || undefined;
  const assets = await prisma.brandAsset.findMany({
    where: clientId ? { clientId } : undefined,
    include: { client: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    assets: assets.map((asset) => ({
      ...asset,
      url: `/api/download?path=${encodeURIComponent(asset.filePath)}`,
    })),
  });
}
