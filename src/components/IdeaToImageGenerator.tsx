"use client";

import { useState, useMemo } from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { GenerationProcessSteps } from "./GenerationProcessSteps";

type Client = {
  id: string;
  name: string;
  industry: string;
  logoUrl?: string | null;
  brandColors: string[];
  fonts: string[];
};

const dimensions = ["1:1", "4:5", "9:16", "16:9"] as const;
const outputFormats = ["PNG", "JPG"] as const;

const dimensionLabels: Record<string, string> = {
  "1:1": "Square 1:1",
  "4:5": "Portrait 4:5",
  "9:16": "Story 9:16",
  "16:9": "Landscape 16:9",
};

const IDEA_EXAMPLES = [
  "A myth vs truth post about chemical peel for a skincare brand",
  "Before and after results carousel for hair transplant clinic",
  "5 reasons to choose solar energy for your home",
  "Weekend offer — 20% off all treatments this Saturday only",
  "An emotional story post about a patient's recovery journey",
];

type GenerationResult = {
  downloadUrl: string;
  aiCopy?: {
    headline?: string;
    subheadline?: string;
    cta?: string;
    caption?: string;
    primaryText?: string;
    hookAngle?: string;
  };
  writtenPrompt: string;
  headline: string;
  subheadline: string;
  cta: string;
  error?: never;
} | {
  error: string;
  downloadUrl?: never;
  writtenPrompt?: never;
};

export function IdeaToImageGenerator({ clients }: { clients: Client[] }) {
  const [idea, setIdea] = useState("");
  const [selectedClientId, setSelectedClientId] = useState(clients[0]?.id ?? "");
  const [dimension, setDimension] = useState<string>("1:1");
  const [outputFormat, setOutputFormat] = useState<string>("PNG");
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState<"writing" | "generating">("writing");
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [promptExpanded, setPromptExpanded] = useState(false);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId),
    [clients, selectedClientId],
  );

  const canGenerate = idea.trim().length >= 5 && !!selectedClient?.logoUrl && !loading;

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canGenerate) return;

    setLoading(true);
    setResult(null);
    setPromptExpanded(false);

    // Stage indicator — GPT-4o takes ~3-5s, image ~10-20s
    setLoadingStage("writing");
    const stageTimer = setTimeout(() => setLoadingStage("generating"), 6000);

    try {
      const response = await fetch("/api/idea-to-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: selectedClientId,
          idea: idea.trim(),
          dimension,
          outputFormat,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setResult({ error: data.error ?? "Generation failed." });
      } else {
        setResult({
          downloadUrl: data.generation.downloadUrl,
          aiCopy: data.aiCopy,
          writtenPrompt: data.writtenPrompt,
          headline: data.headline,
          subheadline: data.subheadline,
          cta: data.cta,
        });
        setPromptExpanded(false);
      }
    } catch {
      setResult({ error: "Network error. Please try again." });
    } finally {
      clearTimeout(stageTimer);
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={generate}
      className="grid gap-6 xl:grid-cols-[420px_1fr]"
    >
      {/* ── LEFT COLUMN — Input panel ── */}
      <section className="space-y-4">

        {/* Brand picker */}
        <div className="glass-card rounded-xl p-5 shadow-panel">
          <label className="label">Brand / Client</label>
          <select
            className="input"
            name="clientId"
            value={selectedClientId}
            onChange={(e) => {
              setSelectedClientId(e.target.value);
              setResult(null);
            }}
            required
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.industry}
              </option>
            ))}
          </select>
          {selectedClient && !selectedClient.logoUrl && (
            <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-950/35 px-3 py-2 text-xs font-bold text-amber-200">
              ⚠ This client needs a logo before generating. Upload one in Clients.
            </p>
          )}
          {selectedClient?.brandColors?.length ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {selectedClient.brandColors.slice(0, 8).map((color) => (
                <span
                  key={color}
                  title={color}
                  className="inline-flex h-5 w-5 rounded-full border border-white/20 shadow"
                  style={{ backgroundColor: color }}
                />
              ))}
              <span className="text-xs text-muted self-center ml-1">
                {selectedClient.fonts.slice(0, 2).join(", ")}
              </span>
            </div>
          ) : null}
        </div>

        {/* Idea textarea */}
        <div className="glass-card rounded-xl p-5 shadow-panel">
          <label className="label flex items-center gap-2">
            <Lightbulb size={15} className="text-primary" />
            Your Idea
          </label>
          <p className="mb-3 text-xs font-semibold text-muted">
            Describe in plain English. The AI analyses it, fetches brand data, and writes its own prompt.
          </p>
          <textarea
            className="input min-h-[130px] resize-none"
            name="idea"
            placeholder={`e.g. "${IDEA_EXAMPLES[0]}"`}
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            required
            minLength={5}
          />
          <div className="mt-3">
            <p className="mb-2 text-xs font-bold text-muted uppercase tracking-wide">Quick examples</p>
            <div className="flex flex-col gap-1">
              {IDEA_EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setIdea(ex)}
                  className="text-left rounded-md px-3 py-1.5 text-xs font-semibold text-muted hover:bg-primary/10 hover:text-primary transition"
                >
                  → {ex}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Dimension + format */}
        <div className="glass-card rounded-xl p-5 shadow-panel">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Dimension</label>
              <select
                className="input"
                name="dimension"
                value={dimension}
                onChange={(e) => setDimension(e.target.value)}
              >
                {dimensions.map((d) => (
                  <option key={d} value={d}>
                    {dimensionLabels[d]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Output format</label>
              <select
                className="input"
                name="outputFormat"
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value)}
              >
                {outputFormats.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* How it works info box */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-xs font-semibold text-muted space-y-1.5">
          <p className="font-bold text-primary flex items-center gap-1.5">
            <Wand2 size={13} /> How Idea to Image works
          </p>
          <p>1. You describe the idea in plain language.</p>
          <p>2. AI reads your brand kit and writes the ad/social copy.</p>
          <p>3. GPT writes the image prompt used by the image model.</p>
          <p>4. The image model generates the final creative using your logo.</p>
        </div>

        <button
          className="btn-primary w-full py-3"
          disabled={!canGenerate}
          type="submit"
        >
          {loading ? (
            <RefreshCw className="animate-spin" size={18} />
          ) : (
            <Sparkles size={18} />
          )}
          {loading
            ? loadingStage === "writing"
              ? "AI writing prompt…"
              : "Generating image…"
            : "Generate from Idea"}
        </button>
      </section>

      {/* ── RIGHT COLUMN — Output panel ── */}
      <section className="glass-card min-h-[680px] rounded-xl p-6 shadow-panel">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-primary">Generated Preview</h2>
            <p className="text-sm text-muted">
              {selectedClient
                ? `${selectedClient.name} · ${selectedClient.industry}`
                : "Select a client"}
            </p>
          </div>
          {result && "downloadUrl" in result && result.downloadUrl ? (
            <a className="btn-secondary" href={result.downloadUrl} download>
              <Download size={17} />
              Download
            </a>
          ) : null}
        </div>
        <GenerationProcessSteps currentStep={loading ? (loadingStage === "writing" ? 1 : 3) : 0} complete={Boolean(result && "downloadUrl" in result && result.downloadUrl)} />

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* Image area */}
          <div className="grid min-h-[520px] place-items-center rounded-xl bg-black/35 p-6">
            {loading ? (
              <div className="text-center space-y-4">
                <Sparkles className="mx-auto animate-pulse text-primary" size={56} />
                <div>
                  <p className="font-bold text-primary">
                    {loadingStage === "writing"
                      ? "AI is analysing your idea…"
                      : "Generating the creative…"}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {loadingStage === "writing"
                      ? "GPT-4o is reading the brand kit and writing a custom prompt."
                      : "Image model is building the final creative with your logo."}
                  </p>
                </div>
                <div className="mx-auto mt-2 flex gap-2 justify-center">
                  {["Idea analysis", "Prompt writing", "Brand injection", "Image generation"].map(
                    (stage, i) => (
                      <span
                        key={stage}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold border transition ${
                          (loadingStage === "writing" && i < 2) ||
                          (loadingStage === "generating" && i >= 2)
                            ? "border-primary/60 bg-primary/15 text-primary"
                            : "border-line bg-surface-low text-muted"
                        }`}
                      >
                        {stage}
                      </span>
                    ),
                  )}
                </div>
              </div>
            ) : result && "downloadUrl" in result && result.downloadUrl ? (
              <img
                src={result.downloadUrl}
                alt="AI-generated creative"
                className="max-h-[620px] rounded-lg object-contain shadow-panel"
              />
            ) : result && "error" in result && result.error ? (
              <div className="max-w-md rounded-lg border border-red-500/30 bg-red-950/40 p-5 text-red-200">
                <p className="font-bold">Generation failed</p>
                <p className="mt-1 text-sm">{result.error}</p>
              </div>
            ) : (
              <div className="aspect-[4/5] w-full max-w-md rounded-xl bg-black p-8 text-white shadow-panel ring-1 ring-primary/40">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold">{selectedClient?.name ?? "Client"}</span>
                    <Lightbulb className="text-primary" />
                  </div>
                  <div>
                    <span className="rounded bg-primary px-3 py-1 text-xs font-bold uppercase">
                      Idea to Image
                    </span>
                    <h3 className="mt-4 text-3xl font-extrabold leading-tight">
                      Describe your idea. AI does the rest.
                    </h3>
                    <p className="mt-4 text-white/75">
                      No headlines, no prompts — just tell us what you want to say.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right sidebar — prompt + copy details */}
          <aside className="rounded-xl border border-line bg-surface-low/75 p-5 space-y-4">
            {result && "downloadUrl" in result && result.downloadUrl ? (
              <>
                <div>
                  <h3 className="font-bold text-ink">Ad copy generated by AI</h3>
                  <div className="mt-3 space-y-2 text-sm">
                    <div className="rounded-lg bg-black/35 px-3 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-muted mb-0.5">Headline</p>
                      <p className="font-semibold text-ink">{result.headline}</p>
                    </div>
                    {result.subheadline && (
                      <div className="rounded-lg bg-black/35 px-3 py-2">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-muted mb-0.5">Subheadline</p>
                        <p className="text-muted">{result.subheadline}</p>
                      </div>
                    )}
                    <div className="rounded-lg bg-black/35 px-3 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-muted mb-0.5">CTA</p>
                      <p className="font-bold text-primary">{result.cta}</p>
                    </div>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setPromptExpanded((v) => !v)}
                    className="flex w-full items-center justify-between rounded-lg border border-line bg-surface-low px-3 py-2 text-xs font-bold text-muted hover:border-primary/40 hover:text-primary transition"
                  >
                    <span className="flex items-center gap-1.5">
                      <Wand2 size={13} />
                      Prompt generated by GPT
                    </span>
                    {promptExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  {promptExpanded && (
                    <pre className="mt-2 max-h-[400px] overflow-y-auto whitespace-pre-wrap rounded-lg bg-black/40 p-4 text-[11px] leading-relaxed text-muted">
                      {result.writtenPrompt}
                    </pre>
                  )}
                </div>
              </>
            ) : (
              <>
                <h3 className="font-bold text-ink">How it works</h3>
                <div className="space-y-3 text-xs text-muted">
                  <div className="flex gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[10px] font-bold text-primary">1</span>
                    <p>Describe your idea in plain English — no prompts, no form fields.</p>
                  </div>
                  <div className="flex gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[10px] font-bold text-primary">2</span>
                    <p>AI writes the copy from the idea and brand kit.</p>
                  </div>
                  <div className="flex gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[10px] font-bold text-primary">3</span>
                    <p>GPT writes the final prompt used by the image model.</p>
                  </div>
                  <div className="flex gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-[10px] font-bold text-primary">4</span>
                    <p>The AI-written prompt is shown so you can learn from it or refine next time.</p>
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      </section>
    </form>
  );
}
