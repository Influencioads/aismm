import { Download } from "lucide-react";
import { prisma } from "@/lib/prisma";

const purposes = ["META_AD", "INSTAGRAM_POST", "FACEBOOK_POST", "STORY_CREATIVE", "REAL_ESTATE_AD", "HEALTHCARE_AD", "FESTIVAL_POST", "OFFER_CREATIVE"];

export default async function HistoryPage({ searchParams }: { searchParams: { clientId?: string; purpose?: string; date?: string } }) {
  const [clients, generations] = await Promise.all([
    prisma.client.findMany({ orderBy: { name: "asc" } }),
    prisma.creativeGeneration.findMany({
      where: {
        clientId: searchParams.clientId || undefined,
        purpose: searchParams.purpose ? (searchParams.purpose as never) : undefined,
        createdAt: searchParams.date
          ? { gte: new Date(`${searchParams.date}T00:00:00.000Z`), lte: new Date(`${searchParams.date}T23:59:59.999Z`) }
          : undefined,
      },
      include: { client: true, user: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="mx-auto max-w-[1440px]">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-primary">History</h1>
        <p className="mt-2 text-muted">Filter previous generations by client, purpose, and date. Download anytime.</p>
      </div>

      <form className="glass-card mb-6 grid gap-4 rounded-xl p-5 shadow-panel md:grid-cols-4">
        <select className="input" name="clientId" defaultValue={searchParams.clientId || ""}>
          <option value="">All clients</option>
          {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
        </select>
        <select className="input" name="purpose" defaultValue={searchParams.purpose || ""}>
          <option value="">All purposes</option>
          {purposes.map((purpose) => <option key={purpose} value={purpose}>{purpose.replaceAll("_", " ")}</option>)}
        </select>
        <input className="input" type="date" name="date" defaultValue={searchParams.date || ""} />
        <button className="btn-primary">Apply Filters</button>
      </form>

      <div className="overflow-hidden rounded-xl border border-line shadow-panel">
        <table className="w-full min-w-[900px] bg-surface-low/90 text-sm">
          <thead className="bg-primary text-left text-white">
            <tr>
              <th className="px-4 py-3">Creative</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Purpose</th>
              <th className="px-4 py-3">Dimension</th>
              <th className="px-4 py-3">Cost</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Download</th>
            </tr>
          </thead>
          <tbody>
            {generations.map((item) => (
              (() => {
                const brief = item.creativeBrief as { audienceAngle?: string; hook?: string; memorySummary?: string } | null;
                const usedReferenceCount = item.referenceImageCount;
                return (
              <tr key={item.id} className="border-b border-line/60">
                <td className="px-4 py-4">
                  <p className="font-bold">{item.headline}</p>
                  <p className="max-w-sm truncate text-muted">{item.errorMessage || brief?.audienceAngle || item.subheadline || item.prompt}</p>
                  {brief?.hook ? <p className="mt-1 max-w-sm truncate text-xs font-semibold text-primary">Plan: {brief.hook}</p> : null}
                  {brief?.memorySummary ? <p className="mt-1 max-w-sm truncate text-xs text-muted">Memory: {brief.memorySummary}</p> : null}
                  <p className="mt-1 text-xs font-bold text-primary">Temporary references used: {usedReferenceCount}</p>
                </td>
                <td className="px-4 py-4">{item.client.name}</td>
                <td className="px-4 py-4">{item.purpose.replaceAll("_", " ")}</td>
                <td className="px-4 py-4">{item.dimension}</td>
                <td className="px-4 py-4">${Number(item.costUsd).toFixed(2)}</td>
                <td className="px-4 py-4">{item.createdAt.toLocaleDateString()}</td>
                <td className="px-4 py-4">
                  {item.imagePath ? <a className="text-primary" href={`/api/download?path=${encodeURIComponent(item.imagePath)}`}><Download size={18} /></a> : <span className="text-muted">Failed</span>}
                </td>
              </tr>
                );
              })()
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
