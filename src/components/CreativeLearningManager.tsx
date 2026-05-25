"use client";

import { useState } from "react";
import { BrainCircuit, Loader2, Upload } from "lucide-react";

type LearningAsset = {
  id: string;
  fileName: string;
  url: string;
  industry: string;
  platform: string;
  purpose: string;
  status: string;
  notes?: string | null;
  insights: Array<{ visualRules: string[]; promptRules: string[]; mistakes: string[]; confidence: string | number }>;
};

const platforms = ["All", "Meta", "Instagram", "Facebook", "Story", "Reels"];
const purposes = ["General", "Offer Creative", "Healthcare Ad", "Real Estate Ad", "Organic Educational Post", "Festival Post"];

export function CreativeLearningManager({ initialAssets }: { initialAssets: LearningAsset[] }) {
  const [assets, setAssets] = useState(initialAssets);
  const [busy, setBusy] = useState("");

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("upload");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/creative-learning/upload", { method: "POST", body: form });
    const data = await response.json();
    setBusy("");
    if (!response.ok) return alert(data.error || "Upload failed.");
    setAssets((items) => [{ ...data.asset, insights: [] }, ...items]);
    event.currentTarget.reset();
  }

  async function analyze(assetId: string) {
    setBusy(assetId);
    const response = await fetch(`/api/creative-learning/${assetId}/analyze`, { method: "POST" });
    const data = await response.json();
    setBusy("");
    if (!response.ok) return alert(data.error || "Analysis failed.");
    setAssets((items) =>
      items.map((item) => (item.id === assetId ? { ...item, status: "analyzed", insights: [data.insight, ...item.insights] } : item)),
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <form onSubmit={upload} className="glass-card rounded-xl p-5 shadow-panel">
        <div className="mb-5 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/15 text-primary"><BrainCircuit size={21} /></div>
          <div>
            <h2 className="text-xl font-extrabold">Upload Creative</h2>
            <p className="text-xs font-semibold text-muted">Store industry-standard examples as internal learning assets.</p>
          </div>
        </div>
        <div className="grid gap-4">
          <div>
            <label className="label">Creative image</label>
            <input className="input" name="file" type="file" accept="image/*" required />
          </div>
          <div>
            <label className="label">Industry</label>
            <input className="input" name="industry" placeholder="Healthcare, Real Estate, Beauty Clinic" required />
          </div>
          <div>
            <label className="label">Platform</label>
            <select className="input" name="platform">{platforms.map((item) => <option key={item}>{item}</option>)}</select>
          </div>
          <div>
            <label className="label">Purpose</label>
            <select className="input" name="purpose">{purposes.map((item) => <option key={item}>{item}</option>)}</select>
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input min-h-24" name="notes" placeholder="What should the system learn from this creative?" />
          </div>
        </div>
        <button className="btn-primary mt-5 w-full" disabled={busy === "upload"}>
          {busy === "upload" ? <Loader2 className="animate-spin" size={17} /> : <Upload size={17} />}
          Upload Learning Creative
        </button>
      </form>

      <section className="grid gap-5 md:grid-cols-2">
        {assets.map((asset) => {
          const insight = asset.insights[0];
          return (
            <div key={asset.id} className="glass-card overflow-hidden rounded-xl shadow-panel">
              <div className="grid aspect-[4/3] place-items-center bg-black/30">
                <img src={asset.url} alt="" className="h-full w-full object-cover" />
              </div>
              <div className="p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="rounded bg-primary/15 px-2 py-1 text-xs font-bold text-primary">{asset.status}</span>
                  <button className="btn-secondary px-3 py-1" disabled={busy === asset.id} onClick={() => analyze(asset.id)}>
                    {busy === asset.id ? <Loader2 className="animate-spin" size={15} /> : "Analyze"}
                  </button>
                </div>
                <p className="font-bold">{asset.industry} · {asset.platform}</p>
                <p className="text-sm text-muted">{asset.purpose}</p>
                {insight ? (
                  <div className="mt-4 space-y-2 text-xs leading-relaxed text-muted">
                    <p><strong className="text-ink">Visual:</strong> {insight.visualRules?.slice(0, 2).join(" ")}</p>
                    <p><strong className="text-ink">Prompt:</strong> {insight.promptRules?.slice(0, 2).join(" ")}</p>
                    <p><strong className="text-ink">Avoid:</strong> {insight.mistakes?.slice(0, 2).join(" ")}</p>
                  </div>
                ) : (
                  <p className="mt-4 text-xs font-semibold text-muted">Not analyzed yet.</p>
                )}
              </div>
            </div>
          );
        })}
        {!assets.length ? <div className="glass-card rounded-xl p-10 text-center text-muted md:col-span-2">No learning creatives uploaded yet.</div> : null}
      </section>
    </div>
  );
}
