import { CreativeLearningManager } from "@/components/CreativeLearningManager";
import { prisma } from "@/lib/prisma";

export default async function CreativeLearningPage() {
  const assets = await prisma.creativeLearningAsset.findMany({
    include: { insights: { orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-primary">Creative Learning</h1>
        <p className="mt-2 text-muted">Upload industry-standard creatives, analyze them, and reuse the insights inside future prompts.</p>
      </div>
      <CreativeLearningManager
        initialAssets={assets.map((asset) => ({
          ...asset,
          url: `/api/download?path=${encodeURIComponent(asset.filePath)}`,
          confidence: undefined,
          insights: asset.insights.map((insight) => ({
            ...insight,
            confidence: insight.confidence.toString(),
          })),
        }))}
      />
    </div>
  );
}
