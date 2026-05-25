"use client";

import { useState, useMemo, useEffect } from "react";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Wand2,
  CheckCircle,
} from "lucide-react";
import { GenerationProcessSteps } from "./GenerationProcessSteps";

type BrandAsset = {
  id: string;
  type: "LOGO" | "REFERENCE" | "GENERATED";
  fileName: string;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
};

type Client = {
  id: string;
  name: string;
  industry: string;
  logoUrl?: string | null;
  brandColors: string[];
  fonts: string[];
  assets: BrandAsset[];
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
  "Create 5 full body laser ads with a flat 50% discount",
  "Generate 4 hydrafacial + skin glow offer creatives starting from ₹1,999",
  "Generate 5 weight loss treatment ads emphasizing premium clinical results",
  "Create 3 weekend organic-style dental clinic posts showing natural smiles",
];

type CreativeResult = {
  id: string;
  downloadUrl: string;
  headline: string;
  subheadline: string;
  cta: string;
  caption: string;
  primaryText: string;
  hookAngle: string;
  writtenPrompt: string;
};

type GenerationItem = {
  index: number;
  status: "pending" | "generating" | "success" | "error";
  copy?: {
    headline: string;
    subheadline: string;
    cta: string;
    caption: string;
    primaryText: string;
    hookAngle: string;
  };
  result?: CreativeResult;
  error?: string;
};

export function IdeasToCreativesGenerator({ clients }: { clients: Client[] }) {
  const [idea, setIdea] = useState("");
  const [selectedClientId, setSelectedClientId] = useState(clients[0]?.id ?? "");
  const [dimension, setDimension] = useState<string>("1:1");
  const [outputFormat, setOutputFormat] = useState<string>("PNG");
  const [count, setCount] = useState<number>(5);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<GenerationItem[]>([]);
  const [expandedIndices, setExpandedIndices] = useState<Record<number, boolean>>({});
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isAutoSwitch, setIsAutoSwitch] = useState<boolean>(true);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId),
    [clients, selectedClientId]
  );

  const clientAssets = useMemo(() => {
    return selectedClient?.assets || [];
  }, [selectedClient]);

  const canGenerate = idea.trim().length >= 5 && !!selectedClient?.logoUrl && !loading;

  // Determine current generating/active items from state
  const itemsWithGenerating = useMemo(() => {
    let foundFirstPending = false;
    return items.map((item) => {
      if (item.status === "pending" && !foundFirstPending && loading) {
        foundFirstPending = true;
        return { ...item, status: "generating" as const };
      }
      return item;
    });
  }, [items, loading]);

  const firstGeneratingIndex = useMemo(() => {
    return itemsWithGenerating.findIndex((item) => item.status === "generating");
  }, [itemsWithGenerating]);

  // Auto-switch index to follow the item currently generating
  useEffect(() => {
    if (isAutoSwitch && firstGeneratingIndex !== -1) {
      setActiveIndex(firstGeneratingIndex);
    }
  }, [firstGeneratingIndex, isAutoSwitch]);

  function toggleAsset(assetId: string) {
    setSelectedAssetIds((prev) =>
      prev.includes(assetId) ? prev.filter((id) => id !== assetId) : [...prev, assetId]
    );
  }

  function togglePrompt(index: number) {
    setExpandedIndices((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  }

  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canGenerate) return;

    setLoading(true);
    setExpandedIndices({});
    setActiveIndex(0);
    setIsAutoSwitch(true);

    // Pre-populate pending items
    const initialItems = Array.from({ length: count }, (_, i) => ({
      index: i,
      status: "pending" as const,
    }));
    setItems(initialItems);

    try {
      const response = await fetch("/api/ideas-to-creatives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: selectedClientId,
          idea: idea.trim(),
          dimension,
          outputFormat,
          count,
          selectedAssetIds,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Generation request failed.");
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("Response body is not readable.");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);

            // Handle initial copy options array
            if (data.status === "copies" && Array.isArray(data.copies)) {
              setItems(
                data.copies.map((copy: any) => ({
                  index: copy.index,
                  status: "pending" as const,
                  copy: {
                    headline: copy.headline,
                    subheadline: copy.subheadline,
                    cta: copy.cta,
                    caption: copy.caption,
                    primaryText: copy.primaryText,
                    hookAngle: copy.hookAngle,
                  },
                }))
              );
              continue;
            }

            if (data.status === "error" && typeof data.index === "undefined") {
              throw new Error(data.error);
            }

            setItems((prev) =>
              prev.map((item) => {
                if (item.index === data.index) {
                  return {
                    ...item,
                    status: data.status,
                    result: data.generation,
                    error: data.error,
                  };
                }
                return item;
              })
            );
          } catch (jsonErr) {
            console.error("Failed to parse stream chunk", jsonErr);
          }
        }
      }
    } catch (err: any) {
      setItems((prev) =>
        prev.map((item) =>
          item.status === "pending" || item.status === "generating"
            ? { ...item, status: "error", error: err.message || "Generation failed." }
            : item
        )
      );
    } finally {
      setLoading(false);
    }
  }

  // Calculate current progress statistics
  const completedCount = items.filter((item) => item.status === "success").length;
  const failedCount = items.filter((item) => item.status === "error").length;
  const itemsToRender = itemsWithGenerating;

  return (
    <form onSubmit={generate} className="grid gap-6 xl:grid-cols-[420px_1fr]">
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
              setItems([]);
              setSelectedAssetIds([]);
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
            Multiple Creative Idea
          </label>
          <p className="mb-3 text-xs font-semibold text-muted">
            Describe your campaign idea. The AI will write custom copies and generate multiple creatives simultaneously.
          </p>
          <textarea
            className="input min-h-[120px] resize-none"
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

        {/* Assets Selector */}
        <div className="glass-card rounded-xl p-5 shadow-panel">
          <label className="label">Assets to use in Creative</label>
          <p className="mb-3 text-xs font-semibold text-muted">
            Select logos or reference images from client library to inject into the design.
          </p>
          {clientAssets.length ? (
            <div className="max-h-[160px] overflow-y-auto border border-line bg-surface-low rounded-lg p-2 grid grid-cols-4 gap-2">
              {clientAssets.map((asset) => {
                const isSelected = selectedAssetIds.includes(asset.id);
                const url = `/api/download?path=${encodeURIComponent(asset.filePath)}`;
                return (
                  <div
                    key={asset.id}
                    onClick={() => toggleAsset(asset.id)}
                    className={`relative cursor-pointer aspect-square rounded-lg border-2 overflow-hidden transition ${
                      isSelected ? "border-primary shadow-glow" : "border-line opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img src={url} alt={asset.fileName} className="h-full w-full object-cover" />
                    {isSelected && (
                      <div className="absolute right-1 top-1 rounded-full bg-primary p-0.5 text-white">
                        <CheckCircle size={10} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted rounded-lg bg-surface-low p-3 text-center border border-line">
              No brand assets uploaded for this client yet.
            </p>
          )}
        </div>

        {/* Options (Count, dimension, format) */}
        <div className="glass-card rounded-xl p-5 shadow-panel space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Creatives Count</label>
              <input
                className="input"
                name="count"
                type="number"
                min={1}
                max={10}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
              />
            </div>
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

        {/* Informational Box */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-xs font-semibold text-muted space-y-1.5">
          <p className="font-bold text-primary flex items-center gap-1.5">
            <Wand2 size={13} /> Multi-Generation Engine
          </p>
          <p>• Takes a single idea description.</p>
          <p>• AI outputs distinct copy sets.</p>
          <p>• GPT creates dedicated image prompts.</p>
          <p>• Generates and displays images in real-time.</p>
        </div>

        <button className="btn-primary w-full py-3" disabled={!canGenerate} type="submit">
          {loading ? <RefreshCw className="animate-spin" size={18} /> : <Sparkles size={18} />}
          {loading ? "Generating Batch..." : "Generate Creatives"}
        </button>
      </section>

      {/* ── RIGHT COLUMN — Stream progress & generated outputs ── */}
      <section className="glass-card min-h-[680px] rounded-xl p-6 shadow-panel">
        <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-extrabold text-primary">Ideas to Creatives Gallery</h2>
            <p className="text-sm text-muted">
              {selectedClient ? `${selectedClient.name} · ${selectedClient.industry}` : "Select a client"}
            </p>
          </div>
          {loading && (
            <div className="flex items-center gap-3 rounded-full bg-primary/10 px-4 py-2 border border-primary/20">
              <Loader2 className="animate-spin text-primary" size={16} />
              <span className="text-xs font-bold text-primary">
                Processed {completedCount + failedCount} of {count}
              </span>
            </div>
          )}
        </div>

        {/* Stream Progress Indicator */}
        {loading && (
          <div className="mb-6 rounded-lg bg-surface-low p-4 border border-line">
            <p className="text-xs font-extrabold text-primary uppercase tracking-wide">Stream Progress</p>
            <div className="mt-2 h-2.5 w-full bg-black/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-500 rounded-full"
                style={{ width: `${((completedCount + failedCount) / count) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Gallery grid of generated creatives */}
        {itemsToRender.length ? (
          <div className="space-y-6">
            {/* Horizontal Tabs for Options */}
            <div className="flex flex-wrap gap-2 border-b border-line pb-4">
              {itemsToRender.map((item, i) => {
                const isActive = i === activeIndex;
                let statusIcon = null;
                let statusColor = "text-muted border-line bg-black/10";

                if (item.status === "pending") {
                  statusIcon = <span className="h-2 w-2 rounded-full bg-muted-foreground/50 animate-pulse" />;
                } else if (item.status === "generating") {
                  statusIcon = <Loader2 size={12} className="animate-spin text-primary" />;
                  statusColor = "border-primary text-primary bg-primary/5";
                } else if (item.status === "success") {
                  statusIcon = <CheckCircle size={12} className="text-emerald-400" />;
                  statusColor = "border-emerald-500/25 text-emerald-400 bg-emerald-500/5";
                } else if (item.status === "error") {
                  statusIcon = <span className="h-2 w-2 rounded-full bg-rose-500" />;
                  statusColor = "border-rose-500/25 text-rose-400 bg-rose-500/5";
                }

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setActiveIndex(i);
                      setIsAutoSwitch(false);
                    }}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition ${
                      isActive
                        ? "border-primary bg-primary/10 text-primary shadow-glow"
                        : `hover:bg-surface-low hover:text-ink ${statusColor}`
                    }`}
                  >
                    {statusIcon}
                    <span>Option {i + 1}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Creative Display */}
            {(() => {
              const activeItem = itemsToRender[activeIndex] || itemsToRender[0];
              if (!activeItem) return null;

              const isExpanded = expandedIndices[activeItem.index] || false;
              const hasCopy = !!activeItem.copy;
              const currentStep = activeItem.status === "success"
                ? 5
                : activeItem.status === "generating"
                  ? 3
                  : activeItem.status === "pending"
                    ? (hasCopy ? 2 : 1)
                    : 0;

              return (
                <div className="space-y-6">
                  {/* Step Indicator */}
                  <GenerationProcessSteps
                    currentStep={currentStep}
                    complete={activeItem.status === "success"}
                  />

                  {/* Detail Grid */}
                  <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
                    {/* Image Area */}
                    <div className="flex flex-col gap-3">
                      <div className={`relative w-full overflow-hidden rounded-xl bg-black/35 flex items-center justify-center border border-line ${
                        dimension === "1:1"
                          ? "aspect-square"
                          : dimension === "4:5"
                            ? "aspect-[4/5]"
                            : dimension === "9:16"
                              ? "aspect-[9/16]"
                              : "aspect-[16/9]"
                      }`}>
                        {activeItem.status === "pending" && (
                          <div className="text-center p-6 text-muted">
                            <Sparkles className="mx-auto mb-2 text-muted/30 animate-pulse" size={48} />
                            <p className="text-xs font-bold uppercase tracking-wider">
                              {hasCopy ? "Copywriter Ready — Awaiting Image" : "Pending Generation"}
                            </p>
                          </div>
                        )}
                        {activeItem.status === "generating" && (
                          <div className="text-center p-6 space-y-3">
                            <Loader2 className="mx-auto animate-spin text-primary" size={48} />
                            <div>
                              <p className="text-xs font-bold text-primary uppercase tracking-wider">
                                Generating Creative...
                              </p>
                              <p className="mt-1 text-[11px] text-muted max-w-[200px] mx-auto leading-normal">
                                OpenAI is writing visual prompt details and rendering logo/assets.
                              </p>
                            </div>
                          </div>
                        )}
                        {activeItem.status === "success" && activeItem.result && (
                          <img
                            src={activeItem.result.downloadUrl}
                            alt={activeItem.result.headline}
                            className="h-full w-full object-cover transition duration-500 hover:scale-105"
                          />
                        )}
                        {activeItem.status === "error" && (
                          <div className="max-w-xs p-6 text-center rounded-lg bg-red-950/45 border border-red-500/30 text-red-200">
                            <p className="font-bold text-sm">Failed to generate</p>
                            <p className="mt-2 text-xs leading-relaxed text-red-300">
                              {activeItem.error || "An unknown error occurred."}
                            </p>
                          </div>
                        )}
                      </div>

                      {activeItem.status === "success" && activeItem.result && (
                        <a
                          href={activeItem.result.downloadUrl}
                          download
                          className="btn-secondary w-full py-2.5 text-xs font-bold flex items-center justify-center gap-2"
                        >
                          <Download size={15} />
                          Download Creative
                        </a>
                      )}
                    </div>

                    {/* Details Column */}
                    <div className="space-y-4">
                      {/* Copy details (render if we have copy details from streaming or success result) */}
                      {hasCopy ? (
                        <div className="space-y-3">
                          {activeItem.copy?.hookAngle && (
                            <div className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs">
                              <span className="font-bold text-primary block uppercase tracking-wider mb-0.5 text-[10px]">
                                Hook Angle
                              </span>
                              <span className="text-ink/90 font-medium">{activeItem.copy.hookAngle}</span>
                            </div>
                          )}

                          <div className="rounded-lg bg-black/35 px-3 py-2 border border-line">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-muted mb-0.5">Headline</p>
                            <p className="font-extrabold text-ink leading-snug">{activeItem.copy?.headline}</p>
                          </div>

                          {activeItem.copy?.subheadline && (
                            <div className="rounded-lg bg-black/35 px-3 py-2 border border-line">
                              <p className="text-[10px] font-bold uppercase tracking-wide text-muted mb-0.5">Subheadline</p>
                              <p className="text-xs font-semibold text-muted-foreground">{activeItem.copy.subheadline}</p>
                            </div>
                          )}

                          {activeItem.copy?.cta && (
                            <div className="rounded-lg bg-black/35 px-3 py-2 border border-line">
                              <p className="text-[10px] font-bold uppercase tracking-wide text-muted mb-0.5">CTA Button Text</p>
                              <p className="text-xs font-bold text-primary">{activeItem.copy.cta}</p>
                            </div>
                          )}

                          {activeItem.copy?.primaryText && (
                            <div className="rounded-lg bg-black/35 px-3 py-2 border border-line">
                              <p className="text-[10px] font-bold uppercase tracking-wide text-muted mb-0.5">Primary Body Text</p>
                              <p className="text-xs text-muted leading-relaxed whitespace-pre-wrap">{activeItem.copy.primaryText}</p>
                            </div>
                          )}

                          {activeItem.copy?.caption && (
                            <div className="rounded-lg bg-black/35 px-3 py-2 border border-line">
                              <p className="text-[10px] font-bold uppercase tracking-wide text-muted mb-0.5">Social Caption</p>
                              <p className="text-xs text-muted leading-relaxed whitespace-pre-wrap">{activeItem.copy.caption}</p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="rounded-lg border border-line bg-black/20 p-5 text-center text-xs text-muted space-y-1">
                          <p className="font-bold">Awaiting copy options...</p>
                          <p>AI is writing unique copywriting variations based on your brand kit.</p>
                        </div>
                      )}

                      {/* GPT Prompt Details */}
                      {activeItem.status === "success" && activeItem.result?.writtenPrompt && (
                        <div>
                          <button
                            type="button"
                            onClick={() => togglePrompt(activeItem.index)}
                            className="flex w-full items-center justify-between rounded-lg border border-line bg-surface-low/50 px-2.5 py-2 text-[11px] font-bold text-muted hover:border-primary/40 hover:text-primary transition"
                          >
                            <span className="flex items-center gap-1.5">
                              <Wand2 size={12} />
                              GPT Prompt Details
                            </span>
                            {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          </button>
                          {isExpanded && (
                            <pre className="mt-2 max-h-[160px] overflow-y-auto whitespace-pre-wrap rounded-lg bg-black/40 p-2.5 text-[10px] leading-relaxed text-muted font-mono border border-line">
                              {activeItem.result.writtenPrompt}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="aspect-[16/9] w-full rounded-xl bg-black/25 flex flex-col items-center justify-center border border-dashed border-line text-center p-8">
            <Sparkles className="text-primary/45 mb-4" size={48} />
            <h3 className="text-xl font-bold leading-tight">Your Creatives Gallery is Empty</h3>
            <p className="mt-2 text-sm text-muted max-w-sm">
              Enter your campaign idea on the left, choose your settings and assets, and generate multiple designs in real-time.
            </p>
          </div>
        )}
      </section>
    </form>
  );
}
