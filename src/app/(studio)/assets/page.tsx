import { Download, Images } from "lucide-react";
import { prisma } from "@/lib/prisma";

const assetTypeClass: Record<string, string> = {
  LOGO: "bg-primary/10 text-primary",
  REFERENCE: "bg-primary/20 text-primary",
  GENERATED: "bg-emerald-500/15 text-emerald-300",
};

export default async function AssetsPage({ searchParams }: { searchParams: { clientId?: string } }) {
  const [clients, assets] = await Promise.all([
    prisma.client.findMany({ orderBy: { name: "asc" } }),
    prisma.brandAsset.findMany({
      where: searchParams.clientId ? { clientId: searchParams.clientId } : undefined,
      include: { client: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="mx-auto max-w-[1440px]">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-4xl font-extrabold text-primary">Asset Library</h1>
          <p className="mt-2 text-muted">Uploaded logos, references, and generated images stored locally first.</p>
        </div>
        <form className="flex gap-2">
          <select className="input w-72" name="clientId" defaultValue={searchParams.clientId || ""}>
            <option value="">All clients</option>
            {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
          </select>
          <button className="btn-secondary">Filter</button>
        </form>
      </div>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {assets.map((asset) => {
          const url = `/api/download?path=${encodeURIComponent(asset.filePath)}`;
          return (
            <div key={asset.id} className="glass-card overflow-hidden rounded-xl shadow-panel">
              <div className="grid aspect-[4/3] place-items-center bg-black/30">
                {asset.mimeType.startsWith("image/") ? (
                  <img src={url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Images className="text-primary" size={48} />
                )}
              </div>
              <div className="p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className={`rounded px-2 py-1 text-xs font-bold ${assetTypeClass[asset.type] || "bg-primary/10 text-primary"}`}>{asset.type}</span>
                  <a className="text-primary" href={url}><Download size={18} /></a>
                </div>
                <p className="truncate font-bold">{asset.fileName}</p>
                <p className="text-sm text-muted">{asset.client.name} · {(asset.sizeBytes / 1024).toFixed(1)} KB</p>
              </div>
            </div>
          );
        })}
      </section>
      {!assets.length ? <div className="glass-card rounded-xl p-10 text-center text-muted">No assets yet. Upload logos in Clients or generate a creative.</div> : null}
    </div>
  );
}
