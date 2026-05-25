import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { analyzeCreativeImage } from "@/lib/creative-learning";

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  await requireUser();
  const asset = await prisma.creativeLearningAsset.findUnique({ where: { id: params.id } });
  if (!asset) {
    return NextResponse.json({ error: "Learning asset not found." }, { status: 404 });
  }
  await prisma.creativeLearningAsset.update({ where: { id: asset.id }, data: { status: "analyzing" } });
  const analysis = await analyzeCreativeImage({
    filePath: asset.filePath,
    mimeType: asset.mimeType,
    industry: asset.industry,
    platform: asset.platform,
    purpose: asset.purpose,
    notes: asset.notes,
  });
  const insight = await prisma.creativeLearningInsight.create({
    data: {
      assetId: asset.id,
      analysis: analysis.analysis,
      visualRules: analysis.visualRules,
      promptRules: analysis.promptRules,
      mistakes: analysis.mistakes,
      confidence: analysis.confidence,
    },
  });
  await prisma.creativeLearningAsset.update({ where: { id: asset.id }, data: { status: "analyzed" } });
  return NextResponse.json({ insight });
}
