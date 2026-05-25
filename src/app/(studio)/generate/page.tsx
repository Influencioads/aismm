import { CreativeGenerator } from "@/components/CreativeGenerator";
import { prisma } from "@/lib/prisma";

export default async function GeneratePage() {
  const clients = await prisma.client.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-primary">Generate Creative</h1>
        <p className="mt-2 text-muted">Select a client, creative purpose, dimensions, tone, and content. The API saves prompt, cost, image, and history.</p>
      </div>
      <CreativeGenerator clients={clients} />
    </div>
  );
}
