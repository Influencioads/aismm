import { prisma } from "@/lib/prisma";
import { CarouselGenerator } from "@/components/CarouselGenerator";

export default async function CarouselPage() {
  const clients = await prisma.client.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-[1440px]">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-primary">AI Carousel Generator</h1>
        <p className="mt-2 max-w-3xl text-muted">
          Generate complete, strategic social media carousels. Crafted using AI-assisted psychology, scroll-stopping hooks, pattern interrupts, and strict brand guideline consistency.
        </p>
      </div>
      <CarouselGenerator clients={clients} />
    </div>
  );
}
