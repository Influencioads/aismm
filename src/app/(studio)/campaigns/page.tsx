import Link from "next/link";
import { CalendarDays, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";

export default async function CampaignsPage() {
  const campaigns = await prisma.campaign.findMany({
    include: { client: true, _count: { select: { creatives: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-[1440px]">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-4xl font-extrabold text-primary">Campaign Planner</h1>
          <p className="mt-2 text-muted">Plan campaign creatives or organic content calendars from one brief.</p>
        </div>
        <Link className="btn-primary" href="/campaigns/new"><Plus size={18} />New Plan</Link>
      </div>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {campaigns.map((campaign) => (
          <Link key={campaign.id} href={`/campaigns/${campaign.id}`} className="glass-card rounded-xl p-5 shadow-panel transition hover:border-primary/50">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/15 text-primary"><CalendarDays size={21} /></div>
              <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
                {campaign.calendarMode === "organic" ? "organic" : campaign.status}
              </span>
            </div>
            <h2 className="text-xl font-extrabold">{campaign.title}</h2>
            <p className="mt-1 text-sm text-muted">{campaign.client.name} · {campaign.objective}</p>
            <p className="mt-4 line-clamp-2 text-sm text-muted">{campaign.originalPrompt}</p>
            <div className="mt-5 flex items-center justify-between text-sm font-bold">
              <span>{campaign._count.creatives} creatives</span>
              <span>${Number(campaign.totalCostUsd).toFixed(2)}</span>
            </div>
          </Link>
        ))}
      </section>

      {!campaigns.length ? (
        <div className="glass-card rounded-xl p-10 text-center text-muted">
          No campaigns yet. Create a monthly campaign or organic content calendar from a single brief.
        </div>
      ) : null}
    </div>
  );
}
