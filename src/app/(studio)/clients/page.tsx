import { ClientManager } from "@/components/ClientManager";
import { prisma } from "@/lib/prisma";

export default async function ClientsPage() {
  const clients = await prisma.client.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { assets: true, generations: true } },
      ideationRules: { orderBy: [{ active: "desc" }, { required: "desc" }, { createdAt: "desc" }] },
    },
  });

  return (
    <div className="mx-auto max-w-[1440px]">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-primary">Clients</h1>
        <p className="mt-2 text-muted">Manage brand kits used by the AI prompt builder.</p>
      </div>
      <ClientManager initialClients={clients} />
    </div>
  );
}
