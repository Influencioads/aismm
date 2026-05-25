import Link from "next/link";
import { DollarSign, Image, Sparkles, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const [clientCount, generationCount, recent, monthCost] = await Promise.all([
    prisma.client.count(),
    prisma.creativeGeneration.count(),
    prisma.creativeGeneration.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { client: true },
    }),
    prisma.creativeGeneration.aggregate({
      where: { createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } },
      _sum: { costUsd: true },
    }),
  ]);

  const stats = [
    { label: "Clients", value: clientCount, icon: Users },
    { label: "Creatives Generated", value: generationCount, icon: Sparkles },
    { label: "Monthly Cost", value: `$${Number(monthCost._sum.costUsd || 0).toFixed(2)}`, icon: DollarSign },
    { label: "Stored Assets", value: await prisma.brandAsset.count(), icon: Image },
  ];

  return (
    <div className="mx-auto max-w-[1440px] space-y-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-4xl font-extrabold text-primary">Workspace Overview</h1>
          <p className="mt-2 text-muted">Your internal AI creative pipeline, clients, assets, costs, and history.</p>
        </div>
        <Link className="btn-primary" href="/generate">Generate Creative</Link>
      </div>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="glass-card rounded-xl p-6 shadow-panel">
            <div className="mb-5 flex items-center justify-between">
              <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/10 text-primary">
                <stat.icon size={21} />
              </div>
              <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">Internal</span>
            </div>
            <p className="text-sm font-semibold text-muted">{stat.label}</p>
            <p className="mt-1 text-3xl font-extrabold">{stat.value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <div className="glass-card rounded-xl p-6 shadow-panel lg:col-span-2">
          <h2 className="text-xl font-bold">Generation Performance</h2>
          <div className="mt-6 h-72 rounded-xl bg-black/30 p-6">
            <div className="h-full w-full rounded-lg bg-[linear-gradient(180deg,rgba(255,45,170,0.22),rgba(255,45,170,0.03))]">
              <svg className="h-full w-full" viewBox="0 0 800 260" preserveAspectRatio="none">
                <path d="M0,210 Q130,155 220,170 T430,120 T620,70 T800,92" fill="none" stroke="#FF2DAA" strokeWidth="6" />
                <path d="M0,210 Q130,155 220,170 T430,120 T620,70 T800,92 L800,260 L0,260 Z" fill="rgba(255,45,170,0.16)" />
              </svg>
            </div>
          </div>
        </div>
        <div className="glass-card rounded-xl p-6 shadow-panel">
          <h2 className="text-xl font-bold">Recent Activity</h2>
          <div className="mt-5 space-y-4">
            {recent.map((item) => (
              <div key={item.id} className="rounded-lg border border-line/70 bg-black/30 p-4">
                <p className="font-bold">{item.headline}</p>
                <p className="text-sm text-muted">{item.client.name} · {item.dimension} · ${Number(item.costUsd).toFixed(2)}</p>
              </div>
            ))}
            {!recent.length ? <p className="text-sm text-muted">No generations yet.</p> : null}
          </div>
        </div>
      </section>
    </div>
  );
}
