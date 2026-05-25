"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, ImagePlus, RefreshCw, Sparkles, X } from "lucide-react";
import { buildCreativeBrief } from "@/lib/creative";

type Client = {
  id: string;
  name: string;
  industry: string;
  brandColors: string[];
  fonts: string[];
  guidelinesText?: string | null;
  memoryInstructions?: string | null;
  logoUrl?: string | null;
};

const purposes = ["Meta Ad", "Instagram Post", "Facebook Post", "Story Creative", "Real Estate Ad", "Healthcare Ad", "Festival Post", "Offer Creative"];
const dimensions = ["1:1", "4:5", "9:16", "16:9"];
const tones = ["Premium", "Luxury", "Emotional", "Minimal", "High CTR", "Corporate"];
const funnelStages = ["Awareness", "Consideration", "Decision", "Conversion", "Retention"];
const copyDensities = ["Minimal", "Balanced", "Bold"];
const outputFormats = ["PNG", "JPG"];

const defaultBrief = {
  purpose: "Meta Ad",
  dimension: "1:1",
  tone: "Premium",
  headline: "Live Above the Skyline",
  subheadline: "Private residences launching this weekend",
  cta: "Book a Visit",
  offer: "Priority booking now open",
  extraInstructions: "Use premium lighting, clean readable text, and a vivid pink CTA accent.",
  campaignObjective: "Generate qualified leads",
  targetAudience: "High-intent buyers researching premium options",
  funnelStage: "Consideration",
  platformPlacement: "Instagram Feed",
  primaryPainPoint: "They want a trustworthy premium solution without confusion",
  proofTrustElement: "Established brand credibility and premium execution",
  offerUrgency: "Limited-time priority access",
  complianceNotes: "Avoid misleading or unsupported claims",
  visualStyle: "Premium editorial social creative",
  compositionStyle: "Hero visual with structured copy zones",
  copyDensity: "Balanced",
  logoPlacement: "Top-left corner",
  ctaPlacement: "Bottom-right high-attention area",
  outputFormat: "PNG",
};

const MAX_REFERENCE_FILES = 15;

export function CreativeGenerator({ clients }: { clients: Client[] }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ downloadUrl?: string; prompt?: string; error?: string } | null>(null);
  const [selectedClientId, setSelectedClientId] = useState(clients[0]?.id || "");
  const [briefState, setBriefState] = useState(defaultBrief);
  const [referenceFiles, setReferenceFiles] = useState<File[]>([]);
  const selectedClient = useMemo(() => clients.find((client) => client.id === selectedClientId), [clients, selectedClientId]);
  const [referencePreviews, setReferencePreviews] = useState<Array<{ file: File; url: string }>>([]);
  useEffect(() => {
    const previews = referenceFiles.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setReferencePreviews(previews);
    return () => previews.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, [referenceFiles]);
  const strategyPlan = useMemo(() => {
    if (!selectedClient) return null;
    return buildCreativeBrief({
      client: selectedClient,
      ...briefState,
      selectedReferenceCount: referenceFiles.length,
    });
  }, [briefState, selectedClient, referenceFiles.length]);

  function syncBriefState(form: HTMLFormElement) {
    const values = Object.fromEntries(new FormData(form).entries());
    setBriefState((current) => ({
      ...current,
      ...Object.fromEntries(Object.entries(values).map(([key, value]) => [key, String(value)])),
    }));
  }

  function addReferenceFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    const incoming = Array.from(fileList).filter((file) => file.type.startsWith("image/"));
    setReferenceFiles((current) => {
      const availableSlots = MAX_REFERENCE_FILES - current.length;
      if (incoming.length > availableSlots) {
        alert(`You can upload up to ${MAX_REFERENCE_FILES} design inspiration references.`);
      }
      return [...current, ...incoming.slice(0, Math.max(0, availableSlots))];
    });
  }

  function removeReferenceFile(index: number) {
    setReferenceFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
  }

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setResult(null);
    const form = new FormData(event.currentTarget);
    referenceFiles.forEach((file) => form.append("referenceFiles", file));
    const response = await fetch("/api/generate", {
      method: "POST",
      body: form,
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setResult({ error: data.error || "Generation failed.", prompt: data.generation?.prompt });
      return;
    }
    setReferenceFiles([]);
    setResult({ downloadUrl: data.generation.downloadUrl, prompt: data.generation.prompt });
  }

  return (
    <form onSubmit={generate} onChange={(event) => syncBriefState(event.currentTarget)} className="grid gap-6 xl:grid-cols-[430px_1fr]">
      <section className="space-y-4">
        <div className="glass-card rounded-xl p-5 shadow-panel">
          <label className="label">Client</label>
          <select
            className="input"
            name="clientId"
            value={selectedClientId}
            onChange={(event) => {
              setSelectedClientId(event.target.value);
              setReferenceFiles([]);
            }}
            required
          >
            {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
          </select>
          {selectedClient && !selectedClient.logoUrl ? (
            <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-950/35 px-3 py-2 text-xs font-bold text-amber-200">
              This client needs a logo before generation.
            </p>
          ) : null}

          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-1">
            <div>
              <label className="label">Purpose</label>
              <select className="input" name="purpose" defaultValue={defaultBrief.purpose}>{purposes.map((item) => <option key={item}>{item}</option>)}</select>
            </div>
            <div>
              <label className="label">Dimension</label>
              <select className="input" name="dimension" defaultValue={defaultBrief.dimension}>{dimensions.map((item) => <option key={item}>{item}</option>)}</select>
            </div>
          </div>

          <div className="mt-4">
            <label className="label">Tone</label>
            <select className="input" name="tone" defaultValue={defaultBrief.tone}>{tones.map((item) => <option key={item}>{item}</option>)}</select>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5 shadow-panel">
          <div className="grid gap-4">
            <div><label className="label">Headline</label><input className="input" name="headline" defaultValue={defaultBrief.headline} required /></div>
            <div><label className="label">Subheadline</label><input className="input" name="subheadline" defaultValue={defaultBrief.subheadline} /></div>
            <div><label className="label">CTA</label><input className="input" name="cta" defaultValue={defaultBrief.cta} /></div>
            <div><label className="label">Offer</label><input className="input" name="offer" defaultValue={defaultBrief.offer} /></div>
            <div><label className="label">Extra instructions</label><textarea className="input min-h-24" name="extraInstructions" defaultValue={defaultBrief.extraInstructions} /></div>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5 shadow-panel">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-primary">Design Inspiration References</h3>
              <p className="mt-1 text-xs font-semibold text-muted">
                Optional. Upload up to 15 images for this generation only. They guide style and composition, are not saved to client memory, and disappear after generation/session.
              </p>
            </div>
            <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-extrabold text-primary">
              {referenceFiles.length} / {MAX_REFERENCE_FILES}
            </span>
          </div>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface-low/70 p-5 text-center transition hover:border-primary/70 hover:bg-primary/10">
            <ImagePlus className="mb-2 text-primary" size={28} />
            <span className="text-sm font-extrabold text-ink">Upload temporary inspiration images</span>
            <span className="mt-1 text-xs font-semibold text-muted">PNG, JPG, or WebP. Max 25MB each.</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(event) => {
                addReferenceFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </label>
          {referencePreviews.length ? (
            <div className="mt-4 grid grid-cols-3 gap-3">
              {referencePreviews.map(({ file, url }, index) => (
                <div key={`${file.name}-${index}`} className="group relative overflow-hidden rounded-lg border border-line bg-surface-low">
                  <img src={url} alt="" className="aspect-square w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeReferenceFile(index)}
                    className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/75 text-white opacity-90 transition hover:bg-primary"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X size={14} />
                  </button>
                  <p className="truncate px-2 py-2 text-[11px] font-bold text-muted">{file.name}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-lg border border-line bg-surface-low/60 p-4 text-center text-xs font-semibold text-muted">
              No temporary design references added for this generation.
            </div>
          )}
        </div>

        <div className="glass-card rounded-xl p-5 shadow-panel">
          <h3 className="mb-4 font-extrabold text-primary">Social & Ads Strategy</h3>
          <div className="grid gap-4">
            <div><label className="label">Campaign objective</label><input className="input" name="campaignObjective" defaultValue={defaultBrief.campaignObjective} /></div>
            <div><label className="label">Target audience</label><input className="input" name="targetAudience" defaultValue={defaultBrief.targetAudience} /></div>
            <div><label className="label">Funnel stage</label><select className="input" name="funnelStage" defaultValue={defaultBrief.funnelStage}>{funnelStages.map((item) => <option key={item}>{item}</option>)}</select></div>
            <div><label className="label">Platform placement</label><input className="input" name="platformPlacement" defaultValue={defaultBrief.platformPlacement} /></div>
            <div><label className="label">Primary pain point/desire</label><textarea className="input min-h-20" name="primaryPainPoint" defaultValue={defaultBrief.primaryPainPoint} /></div>
            <div><label className="label">Proof/trust element</label><input className="input" name="proofTrustElement" defaultValue={defaultBrief.proofTrustElement} /></div>
            <div><label className="label">Offer urgency</label><input className="input" name="offerUrgency" defaultValue={defaultBrief.offerUrgency} /></div>
            <div><label className="label">Compliance notes</label><textarea className="input min-h-20" name="complianceNotes" defaultValue={defaultBrief.complianceNotes} /></div>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5 shadow-panel">
          <h3 className="mb-4 font-extrabold text-primary">Senior Designer Direction</h3>
          <div className="grid gap-4">
            <div><label className="label">Visual style</label><input className="input" name="visualStyle" defaultValue={defaultBrief.visualStyle} /></div>
            <div><label className="label">Composition style</label><input className="input" name="compositionStyle" defaultValue={defaultBrief.compositionStyle} /></div>
            <div><label className="label">Copy density</label><select className="input" name="copyDensity" defaultValue={defaultBrief.copyDensity}>{copyDensities.map((item) => <option key={item}>{item}</option>)}</select></div>
            <div><label className="label">Logo placement</label><input className="input" name="logoPlacement" defaultValue={defaultBrief.logoPlacement} /></div>
            <div><label className="label">CTA placement</label><input className="input" name="ctaPlacement" defaultValue={defaultBrief.ctaPlacement} /></div>
            <div><label className="label">Output format</label><select className="input" name="outputFormat" defaultValue={defaultBrief.outputFormat}>{outputFormats.map((item) => <option key={item}>{item}</option>)}</select></div>
          </div>
        </div>

        <button className="btn-primary w-full py-3" disabled={loading || !clients.length || !selectedClient?.logoUrl}>
          {loading ? <RefreshCw className="animate-spin" size={18} /> : <Sparkles size={18} />}
          {loading ? "Generating..." : "Generate Creative"}
        </button>
      </section>

      <section className="glass-card min-h-[680px] rounded-xl p-6 shadow-panel">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-primary">Generated Preview</h2>
            <p className="text-sm text-muted">{selectedClient ? `${selectedClient.name} · ${selectedClient.industry}` : "Select a client"}</p>
          </div>
          {result?.downloadUrl ? <a className="btn-secondary" href={result.downloadUrl}><Download size={17} />Download</a> : null}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_330px]">
          <div className="grid min-h-[520px] place-items-center rounded-xl bg-black/35 p-6">
            {loading ? (
              <div className="text-center">
                <Sparkles className="mx-auto mb-4 animate-pulse text-primary" size={56} />
                <p className="font-bold text-primary">Synthesizing final creative...</p>
                <p className="text-sm text-muted">OpenAI image generation is running with your brand kit.</p>
              </div>
            ) : result?.downloadUrl ? (
              <img src={result.downloadUrl} alt="Generated creative" className="max-h-[620px] rounded-lg object-contain shadow-panel" />
            ) : result?.error ? (
              <div className="max-w-md rounded-lg border border-red-500/30 bg-red-950/40 p-5 text-red-200">
                <p className="font-bold">Generation failed</p>
                <p className="mt-1 text-sm">{result.error}</p>
              </div>
            ) : (
              <div className="aspect-[4/5] w-full max-w-md rounded-xl bg-black p-8 text-white shadow-panel ring-1 ring-primary/40">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold">{selectedClient?.name || "Client"}</span>
                    <Sparkles className="text-primary" />
                  </div>
                  <div>
                    <span className="rounded bg-primary px-3 py-1 text-xs font-bold uppercase">Preview</span>
                    <h3 className="mt-4 text-4xl font-extrabold leading-tight">Ready for your next creative.</h3>
                    <p className="mt-4 text-white/75">Fill the controls and generate an ad image.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
          <aside className="rounded-xl border border-line bg-surface-low/75 p-5">
            <h3 className="font-bold">Creative Strategy Plan</h3>
            {strategyPlan ? (
              <div className="mt-3 space-y-3 rounded-lg bg-black/35 p-4 text-xs leading-relaxed text-muted">
                <p><strong className="text-ink">Audience angle:</strong> {strategyPlan.audienceAngle}</p>
                <p><strong className="text-ink">Hook:</strong> {strategyPlan.hook}</p>
                <p><strong className="text-ink">Copy hierarchy:</strong> {strategyPlan.copyHierarchy}</p>
                <p><strong className="text-ink">Visual hierarchy:</strong> {strategyPlan.visualHierarchy}</p>
                <p><strong className="text-ink">Layout:</strong> {strategyPlan.layoutPlan}</p>
                <p><strong className="text-ink">Brand:</strong> {strategyPlan.colorFontUsage}</p>
                <p><strong className="text-ink">Logo:</strong> {strategyPlan.logoUsage}</p>
                <p><strong className="text-ink">CTA:</strong> {strategyPlan.ctaTreatment}</p>
                <p><strong className="text-ink">Memory:</strong> {strategyPlan.memorySummary}</p>
                <p><strong className="text-ink">Ideation:</strong> {strategyPlan.ideationSummary}</p>
                <p><strong className="text-ink">Learning:</strong> {strategyPlan.learningSummary}</p>
                <p><strong className="text-ink">References:</strong> {strategyPlan.referenceDirection}</p>
                <p><strong className="text-ink">Avoid:</strong> {strategyPlan.negativePrompts}</p>
              </div>
            ) : null}
            <h3 className="mt-5 font-bold">Auto Prompt</h3>
            <pre className="mt-3 max-h-[560px] whitespace-pre-wrap rounded-lg bg-surface-low p-4 text-xs leading-relaxed text-muted">
              {result?.prompt || "The final prompt will appear here after generation, combining client colors, fonts, guidelines, purpose, content, CTA, and readability rules."}
            </pre>
          </aside>
        </div>
      </section>
    </form>
  );
}
