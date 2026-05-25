import { IdeaToImageGenerator } from "@/components/IdeaToImageGenerator";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Idea to Image — Influencio AI SMM Tool",
  description:
    "Describe a creative idea in plain English. AI analyses it, fetches your brand kit, writes an optimised prompt, and generates the image instantly.",
};

export default async function IdeaToImagePage() {
  const clients = await prisma.client.findMany({
    select: {
      id: true,
      name: true,
      industry: true,
      logoUrl: true,
      brandColors: true,
      fonts: true,
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-primary">Idea to Image</h1>
        <p className="mt-2 text-muted">
          Describe your idea in plain language. AI reads the brand kit, writes its own prompt, and
          generates the creative — no manual form filling required.
        </p>
      </div>
      <IdeaToImageGenerator clients={clients} />
    </div>
  );
}
