import { IdeasToCreativesGenerator } from "@/components/IdeasToCreativesGenerator";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Ideas to Creatives — Influencio AI SMM Tool",
  description:
    "Generate multiple brand-aligned creatives in real-time from a single concept description using your asset library.",
};

export default async function IdeasToCreativesPage() {
  const clients = await prisma.client.findMany({
    include: {
      assets: {
        where: {
          type: { in: ["LOGO", "REFERENCE", "GENERATED"] },
          mimeType: { startsWith: "image/" },
        },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-primary">Ideas to Creatives</h1>
        <p className="mt-2 text-muted">
          Transform a single marketing idea into a batch of different creatives. The AI automatically writes unique copywriting variations and runs them in parallel using selected client brand assets.
        </p>
      </div>
      <IdeasToCreativesGenerator clients={clients} />
    </div>
  );
}
