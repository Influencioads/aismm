import { SmmAgentDashboard } from "@/components/SmmAgentDashboard";
import { prisma } from "@/lib/prisma";
import { isSmmClientReady, resolveSmmClientSettings } from "@/lib/smm-agent";

export default async function SmmAgentPage() {
  const [clients, latestRun] = await Promise.all([
    prisma.client.findMany({
      include: {
        aiSmmSetting: true,
        assets: { where: { type: "LOGO" }, orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { name: "asc" },
    }),
    prisma.aiSmmAgentRun.findFirst({
      orderBy: { createdAt: "desc" },
      include: {
        clients: {
          include: {
            client: true,
            campaign: {
              include: {
                creatives: {
                  include: { creativeGeneration: true, carouselBatch: { include: { slides: true } } },
                  orderBy: { sortOrder: "asc" },
                },
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
  ]);

  const serializedClients = clients.map((client) => {
    const readiness = isSmmClientReady(client, Boolean(client.assets.length));
    return {
      id: client.id,
      name: client.name,
      industry: client.industry,
      active: client.active,
      ready: readiness.ready,
      readyReasons: readiness.reasons,
      settings: resolveSmmClientSettings(client.aiSmmSetting),
    };
  });

  const serializedRun = latestRun
    ? {
        id: latestRun.id,
        contentMonth: latestRun.contentMonth,
        status: latestRun.status,
        approvedAt: latestRun.approvedAt?.toISOString() || null,
        totalCostUsd: latestRun.totalCostUsd.toString(),
        clients: latestRun.clients.map((item) => ({
          id: item.id,
          status: item.status,
          skippedReason: item.skippedReason,
          singleImageCount: item.singleImageCount,
          carouselCount: item.carouselCount,
          client: { id: item.client.id, name: item.client.name, industry: item.client.industry },
          campaign: item.campaign
            ? {
                id: item.campaign.id,
                title: item.campaign.title,
                status: item.campaign.status,
                creatives: item.campaign.creatives.map((creative) => ({
                  id: creative.id,
                  sortOrder: creative.sortOrder,
                  calendarDate: creative.calendarDate.toISOString().slice(0, 10),
                  headline: creative.headline,
                  platform: creative.platform,
                  dimension: creative.dimension,
                  assetFormat: creative.assetFormat,
                  status: creative.status,
                  imagePath: creative.creativeGeneration?.imagePath || null,
                  carouselSlideCount: creative.carouselSlideCount,
                })),
              }
            : null,
        })),
      }
    : null;

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-primary">AI SMM Agent</h1>
        <p className="mt-2 text-muted">
          Monthly organic calendars for active, brand-ready clients. The AI plans strategy, writes prompts, and GPT image generation starts only after approval.
        </p>
      </div>
      <SmmAgentDashboard clients={serializedClients} latestRun={serializedRun} />
    </div>
  );
}
