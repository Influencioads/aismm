"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, ExternalLink, Loader2, MonitorSmartphone, Sparkles } from "lucide-react";
import { GenerationProcessSteps } from "./GenerationProcessSteps";

type Client = {
  id: string;
  name: string;
  industry: string;
  logoUrl?: string | null;
  brandColors: string[];
  fonts: string[];
};

type DisplayCreative = {
  id: string;
  sortOrder: number;
  width: number;
  height: number;
  angle: string;
  psychology: string;
  headline: string;
  description: string;
  cta: string;
  visualDirection: string;
  funnelStage: string;
  emotionalTrigger: string;
  conversionReasoning: string;
  imagePrompt?: string;
  imageUrl?: string | null;
  imagePath?: string | null;
  status: string;
  errorMessage?: string | null;
};

type DisplayBatch = {
  id: string;
  status: string;
  totalCostUsd: string;
  strategy?: {
    summary?: string;
    research?: string[];
    policyGuardrails?: string[];
  };
  responsiveAssets?: {
    shortHeadlines?: string[];
    longHeadlines?: string[];
    descriptions?: string[];
    ctas?: string[];
    logoSafeNotes?: string[];
  };
  creatives: DisplayCreative[];
};

const tones = ["Premium High CTR", "Luxury", "Minimal", "Trust-focused", "Bold Offer", "Corporate"];
const objectives = ["Lead generation", "Conversions", "Traffic", "Awareness", "Retargeting", "Sales"];
const stages = [
  "Researching business context...",
  "Mapping Google Display dimensions...",
  "Writing 20 strategic creative angles...",
  "Generating display-ready images...",
  "Exporting exact pixel sizes...",
  "Saving batch and download links...",
];

const defaultBrief =
  "Generate 20 Google Display ad assets for a premium offer campaign. Use clean visual hierarchy, strong CTA visibility, mobile readability, and distinct strategic angles.";

function statusClass(status: string) {
  if (status === "completed") return "bg-emerald-500/15 text-emerald-300";
  if (status === "completed_with_errors") return "bg-amber-500/15 text-amber-200";
  if (status === "failed") return "bg-red-500/15 text-red-300";
  if (status === "generating") return "bg-primary/15 text-primary";
  return "bg-surface-mid text-muted";
}

export function GoogleDisplayGenerator({ clients }: { clients: Client[] }) {
  const [loading, setLoading] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState("");
  const [batch, setBatch] = useState<DisplayBatch | null>(null);
  const [selectedClientId, setSelectedClientId] = useState(clients[0]?.id || "");
  const selectedClient = useMemo(() => clients.find((client) => client.id === selectedClientId), [clients, selectedClientId]);

  useEffect(() => {
    if (!loading) {
      setStageIndex(0);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setStageIndex((current) => Math.min(current + 1, stages.length - 1));
    }, 4500);
    return () => window.clearInterval(timer);
  }, [loading]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setBatch(null);
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/google-display/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: form.get("clientId"),
        brief: form.get("brief"),
        objective: form.get("objective"),
        audience: form.get("audience"),
        offer: form.get("offer"),
        landingPageUrl: form.get("landingPageUrl"),
        tone: form.get("tone"),
        complianceNotes: form.get("complianceNotes"),
      }),
    });
    const data = await response.json().catch(() => ({}));
    setLoading(false);
    if (!response.ok) {
      setError(data.error || "Unable to generate Google Display assets.");
      return;
    }
    setBatch(data.batch);
  }

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[430px_1fr]">
      <section className="space-y-5">
        <div className="glass-card rounded-xl p-5 shadow-panel">
          <div className="mb-5 flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/15 text-primary">
              <MonitorSmartphone size={21} />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-primary">Google Display Controls</h2>
              <p className="text-xs font-semibold text-muted">One click creates 20 exact-size display assets.</p>
            </div>
          </div>
          <div className="grid gap-4">
            <div>
              <label className="label">Client</label>
              <select className="input" name="clientId" value={selectedClientId} onChange={(event) => setSelectedClientId(event.target.value)} required>
                {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
              </select>
              {selectedClient && !selectedClient.logoUrl ? (
                <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-950/35 px-3 py-2 text-xs font-bold text-amber-200">
                  This client needs a logo before Google Display generation.
                </p>
              ) : null}
            </div>
            <div>
              <label className="label">Objective</label>
              <select className="input" name="objective" defaultValue="Lead generation">
                {objectives.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Tone</label>
              <select className="input" name="tone" defaultValue="Premium High CTR">
                {tones.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Audience</label>
              <input className="input" name="audience" defaultValue="High-intent prospects comparing premium options" required />
            </div>
            <div>
              <label className="label">Offer</label>
              <input className="input" name="offer" defaultValue="Limited-time consultation slots available" />
            </div>
            <div>
              <label className="label">Landing page URL</label>
              <input className="input" name="landingPageUrl" type="url" placeholder="https://example.com/offer" />
            </div>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5 shadow-panel">
          <label className="label">Campaign brief</label>
          <textarea className="input min-h-44" name="brief" defaultValue={defaultBrief} required />
          <div className="mt-4">
            <label className="label">Compliance notes</label>
            <textarea
              className="input min-h-24"
              name="complianceNotes"
              defaultValue="Avoid misleading claims, fake urgency, unsupported guarantees, clickbait, all-caps spam, and fake UI buttons."
            />
          </div>
        </div>

        <button className="btn-primary w-full py-3" disabled={loading || !clients.length || !selectedClient?.logoUrl}>
          {loading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
          {loading ? "Generating Google Display assets..." : "Generate 20 Google Display Ad Assets"}
        </button>
        {loading ? <p className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-bold text-primary">{stages[stageIndex]}</p> : null}
        <GenerationProcessSteps currentStep={loading ? Math.min(4, stageIndex) : 0} complete={Boolean(batch?.creatives.some((creative) => creative.imageUrl))} />
        {error ? <p className="rounded-lg border border-red-500/30 bg-red-950/40 px-3 py-2 text-sm font-semibold text-red-200">{error}</p> : null}
      </section>

      <section className="space-y-5">
        <div className="glass-card rounded-xl p-6 shadow-panel">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div>
              <h2 className="text-2xl font-extrabold text-primary">Generated Display Batch</h2>
              <p className="mt-1 text-sm text-muted">
                {batch ? `${batch.creatives.length} assets · $${Number(batch.totalCostUsd).toFixed(2)} estimated image cost` : "Results will appear here after generation."}
              </p>
            </div>
            {batch ? <span className={`rounded-full px-3 py-2 text-sm font-extrabold ${statusClass(batch.status)}`}>{batch.status}</span> : null}
          </div>
          {batch?.strategy ? (
            <div className="mt-5 grid gap-4 lg:grid-cols-3">
              <div className="rounded-lg border border-line bg-surface-low p-4">
                <h3 className="font-bold text-primary">Strategy</h3>
                <p className="mt-2 text-sm text-muted">{batch.strategy.summary}</p>
              </div>
              <div className="rounded-lg border border-line bg-surface-low p-4">
                <h3 className="font-bold text-primary">Research Layer</h3>
                <ul className="mt-2 space-y-1 text-xs font-semibold text-muted">
                  {(batch.strategy.research || []).map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
              <div className="rounded-lg border border-line bg-surface-low p-4">
                <h3 className="font-bold text-primary">Responsive Text Assets</h3>
                <p className="mt-2 text-xs font-semibold text-muted">{batch.responsiveAssets?.shortHeadlines?.join(" · ")}</p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(batch?.creatives || []).map((creative) => (
            <article key={creative.id} className="glass-card overflow-hidden rounded-xl p-4 shadow-panel">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold text-primary">#{creative.sortOrder} · {creative.width}x{creative.height}</p>
                  <h3 className="mt-1 font-extrabold">{creative.angle}</h3>
                </div>
                <span className={`rounded-full px-2 py-1 text-[11px] font-bold ${statusClass(creative.status)}`}>{creative.status}</span>
              </div>
              <div className="grid aspect-[1.91/1] place-items-center overflow-hidden rounded-lg bg-black/35">
                {creative.imageUrl ? (
                  <img src={creative.imageUrl} alt={creative.headline} className="h-full w-full object-contain" />
                ) : (
                  <p className="px-4 text-center text-xs font-bold text-muted">{creative.errorMessage || "No image generated yet."}</p>
                )}
              </div>
              <h4 className="mt-4 text-lg font-extrabold">{creative.headline}</h4>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-primary">Ad copy generated by AI</p>
              <p className="mt-1 text-sm text-muted">{creative.description}</p>
              <p className="mt-3 text-xs font-semibold text-muted"><strong className="text-ink">Psychology:</strong> {creative.psychology}</p>
              <p className="mt-1 text-xs font-semibold text-muted"><strong className="text-ink">Funnel:</strong> {creative.funnelStage} · {creative.emotionalTrigger}</p>
              <p className="mt-1 text-xs font-semibold text-muted"><strong className="text-ink">Why it converts:</strong> {creative.conversionReasoning}</p>
              <details className="mt-3 rounded-lg border border-line bg-black/25 p-3">
                <summary className="cursor-pointer text-xs font-bold text-primary">Prompt generated by GPT</summary>
                <p className="mt-2 whitespace-pre-wrap text-xs text-muted">{creative.imagePrompt}</p>
              </details>
              <div className="mt-4 flex items-center gap-2">
                {creative.imagePath ? (
                  <a className="btn-secondary flex-1 justify-center" href={`/api/download?path=${encodeURIComponent(creative.imagePath)}`}>
                    <Download size={16} />Download
                  </a>
                ) : null}
                {creative.imageUrl ? (
                  <a className="btn-secondary px-3" href={creative.imageUrl} target="_blank" rel="noreferrer" aria-label="Open asset">
                    <ExternalLink size={16} />
                  </a>
                ) : null}
              </div>
            </article>
          ))}
        </div>

        {!batch && !loading ? (
          <div className="glass-card rounded-xl p-10 text-center text-muted">
            Enter a brief and generate a Google Display batch. The app will output 20 strategic, exact-size assets with download links.
          </div>
        ) : null}
      </section>
    </form>
  );
}
