"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Layers,
  Loader2,
  Sparkles,
  Info,
  Palette,
  Type,
  ArrowRightLeft,
  Image as ImageIcon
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

type Slide = {
  id: string;
  sortOrder: number;
  slideTitle: string;
  mainCopy: string;
  designInstructions: string;
  visualComposition: string;
  typographyDirection: string;
  colorUsage: string;
  iconSuggestions: string;
  imagePrompt: string;
  transitionIdea: string;
  imageUrl?: string | null;
  imagePath?: string | null;
  status: string;
  errorMessage?: string | null;
};

type CarouselBatch = {
  id: string;
  topic: string;
  platform: string;
  slideCount: number;
  contentType: string;
  toneStyle: string;
  status: string;
  slides: Slide[];
};

const platforms = ["Instagram", "LinkedIn", "Facebook", "Twitter/X"];
const contentTypes = ["Educational/How-to", "Storytelling", "Case Study/Proof", "Myth-busting", "Listicle/Tips"];
const tones = [
  "Premium/Luxury",
  "Playful/Witty",
  "Bold/Disruptive",
  "Minimalist",
  "Meme-native",
  "Corporate/Trustworthy",
  "Emotional"
];

const loadingStages = [
  "Researching client guidelines & assets...",
  "Analyzing social media patterns...",
  "Drafting scroll-stopping copywriting hooks...",
  "Planning visual hierarchy and compositions...",
  "Rendering slide-by-slide graphics via DALL-E...",
  "Assembling final carousel batch assets..."
];

export function CarouselGenerator({ clients }: { clients: Client[] }) {
  const [loading, setLoading] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState("");
  const [batch, setBatch] = useState<CarouselBatch | null>(null);
  
  const [selectedClientId, setSelectedClientId] = useState(clients[0]?.id || "");
  const selectedClient = useMemo(() => clients.find((c) => c.id === selectedClientId), [clients, selectedClientId]);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  // Auto-progress the loading message
  useEffect(() => {
    if (!loading) {
      setStageIndex(0);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setStageIndex((current) => Math.min(current + 1, loadingStages.length - 1));
    }, 5500);
    return () => window.clearInterval(timer);
  }, [loading]);

  // Adjust active slide index when slides load
  useEffect(() => {
    if (batch?.slides?.length) {
      setActiveSlideIndex(0);
    }
  }, [batch]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setBatch(null);
    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/carousel/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: form.get("clientId"),
          platform: form.get("platform"),
          slideCount: Number(form.get("slideCount")),
          topic: form.get("topic"),
          contentType: form.get("contentType"),
          toneStyle: form.get("toneStyle"),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Unable to generate carousel batch.");
      }
      setBatch(data.batch || data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }

  const activeSlide = batch?.slides?.[activeSlideIndex];

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[430px_1fr]">
      {/* SIDEBAR CONTROLS */}
      <section className="space-y-5">
        <div className="glass-card rounded-xl p-5 shadow-panel border border-line bg-black/40 backdrop-blur-md">
          <div className="mb-5 flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/15 text-primary shadow-glow">
              <Layers size={21} />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-primary">Carousel Controls</h2>
              <p className="text-xs font-semibold text-muted">Generate AI-assisted multi-slide carousels.</p>
            </div>
          </div>

          <div className="grid gap-4">
            <div>
              <label className="label">Brand / Client</label>
              <select
                className="input"
                name="clientId"
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                required
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-muted font-medium flex items-center gap-1.5">
                <Info size={12} className="text-primary" />
                {selectedClient?.logoUrl
                  ? "✓ Logo configured. Slides will render logo overlays."
                  : "ℹ Logo is optional for carousel slides."}
              </p>
            </div>

            <div>
              <label className="label">Social Platform</label>
              <select className="input" name="platform" defaultValue="Instagram">
                {platforms.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Slide Count</label>
              <select className="input" name="slideCount" defaultValue="5">
                {[3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <option key={num} value={num}>
                    {num} Slides
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Content Type</label>
              <select className="input" name="contentType" defaultValue="Educational/How-to">
                {contentTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Tone & Style</label>
              <select className="input" name="toneStyle" defaultValue="Premium/Luxury">
                {tones.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5 shadow-panel border border-line bg-black/40 backdrop-blur-md">
          <label className="label">Topic / Goal of Carousel</label>
          <textarea
            className="input min-h-32"
            name="topic"
            placeholder="e.g., Explain the 3 biggest mistakes brands make with skincare products and how to avoid them with correct routines."
            defaultValue="3 secrets skincare brands use to lock in client hydration without oily residues."
            required
          />
        </div>

        <button
          type="submit"
          className="btn-primary w-full py-3.5 text-base font-extrabold flex items-center justify-center gap-2 shadow-glow"
          disabled={loading || !clients.length}
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={20} />
              Generating Carousel...
            </>
          ) : (
            <>
              <Sparkles size={20} />
              Generate Carousel
            </>
          )}
        </button>

        {loading && (
          <div className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary animate-pulse">
            {loadingStages[stageIndex]}
          </div>
        )}
        <GenerationProcessSteps currentStep={loading ? Math.min(4, stageIndex) : 0} complete={Boolean(batch?.slides.some((slide) => slide.imageUrl))} />

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm font-semibold text-red-200">
            {error}
          </div>
        )}
      </section>

      {/* GENERATION RESULTS SECTION */}
      <section className="space-y-6">
        {batch ? (
          <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
            {/* CAROUSEL MOCK PREVIEW (Left Side of Results) */}
            <div className="flex flex-col items-center">
              <div className="w-full max-w-[340px] aspect-[4/5] rounded-3xl overflow-hidden shadow-panel border-4 border-black/80 bg-black flex flex-col relative group">
                {/* Background Image / Placeholder */}
                {activeSlide?.imageUrl ? (
                  <img
                    src={activeSlide.imageUrl}
                    alt={activeSlide.slideTitle}
                    className="absolute inset-0 w-full h-full object-cover brightness-[0.4]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-tr from-surface-low via-black to-surface-mid opacity-90 flex flex-col items-center justify-center p-6 text-center">
                    <ImageIcon size={48} className="text-primary/40 mb-3 animate-pulse" />
                    <p className="text-xs text-muted">Slide Background Image Rendering...</p>
                  </div>
                )}

                {/* Slide Number Header */}
                <div className="relative z-10 p-5 flex justify-between items-center text-xs font-bold text-white/80">
                  <span>{selectedClient?.name}</span>
                  <span className="bg-primary/25 px-2.5 py-1 rounded-full border border-primary/30">
                    Slide {activeSlideIndex + 1} / {batch.slides.length}
                  </span>
                </div>

                {/* Main Content Pane */}
                <div className="relative z-10 flex-1 flex flex-col justify-center px-6 py-4 text-white">
                  <h3
                    className="text-2xl font-extrabold tracking-tight mb-4"
                    style={{ fontFamily: selectedClient?.fonts?.[0] || "sans-serif" }}
                  >
                    {activeSlide?.slideTitle}
                  </h3>
                  <p className="text-sm font-medium leading-relaxed leading-relaxed opacity-95">
                    {activeSlide?.mainCopy}
                  </p>
                </div>

                {/* Progress bar / dot indicators */}
                <div className="relative z-10 px-6 py-4 flex gap-1 justify-center">
                  {batch.slides.map((_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === activeSlideIndex ? "w-6 bg-primary" : "w-1.5 bg-white/30"
                      }`}
                    />
                  ))}
                </div>

                {/* Left/Right Arrow Navigation */}
                <button
                  type="button"
                  className="absolute left-2 top-1/2 -translate-y-1/2 h-9 w-9 grid place-items-center rounded-full bg-black/60 border border-white/10 text-white z-20 opacity-0 group-hover:opacity-100 transition duration-300"
                  onClick={() => setActiveSlideIndex((prev) => Math.max(0, prev - 1))}
                  disabled={activeSlideIndex === 0}
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 grid place-items-center rounded-full bg-black/60 border border-white/10 text-white z-20 opacity-0 group-hover:opacity-100 transition duration-300"
                  onClick={() => setActiveSlideIndex((prev) => Math.min(batch.slides.length - 1, prev + 1))}
                  disabled={activeSlideIndex === batch.slides.length - 1}
                >
                  <ChevronRight size={20} />
                </button>
              </div>

              {/* Navigation dots with titles under the mock */}
              <div className="mt-4 flex gap-2 overflow-x-auto py-2 w-full max-w-[340px] justify-center scrollbar-none">
                {batch.slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition duration-200 border ${
                      i === activeSlideIndex
                        ? "bg-primary border-primary text-white shadow-glow"
                        : "bg-surface border-line text-muted hover:text-primary hover:border-primary/40"
                    }`}
                    onClick={() => setActiveSlideIndex(i)}
                  >
                    Slide {s.sortOrder}
                  </button>
                ))}
              </div>
            </div>

            {/* DETAILS PANEL (Right Side of Results) */}
            <div className="space-y-5">
              <div className="glass-card rounded-xl p-6 shadow-panel border border-line bg-black/30 backdrop-blur-sm">
                <div className="flex justify-between items-start gap-4 mb-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-widest text-primary">
                      Slide Specification
                    </span>
                    <h3 className="text-2xl font-extrabold mt-1 text-ink">
                      {activeSlide?.slideTitle}
                    </h3>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold border ${
                      activeSlide?.status === "completed"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : activeSlide?.status === "failed"
                        ? "bg-red-500/10 border-red-500/30 text-red-300"
                        : "bg-primary/10 border-primary/30 text-primary animate-pulse"
                    }`}
                  >
                    {activeSlide?.status}
                  </span>
                </div>

                <div className="rounded-lg bg-black/45 p-4 border border-line mb-5">
                  <span className="text-xs text-muted font-bold block mb-1">Slide Copy</span>
                  <p className="text-ink font-semibold leading-relaxed">
                    {activeSlide?.mainCopy}
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="bg-surface-mid/40 rounded-lg p-4 border border-line/60">
                    <div className="flex items-center gap-2 text-primary font-bold text-sm mb-2">
                      <Info size={16} />
                      <span>Design & Hierarchy</span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted">
                      <strong>Instructions:</strong> {activeSlide?.designInstructions}
                    </p>
                    <p className="text-xs leading-relaxed text-muted mt-2">
                      <strong>Composition:</strong> {activeSlide?.visualComposition}
                    </p>
                  </div>

                  <div className="bg-surface-mid/40 rounded-lg p-4 border border-line/60">
                    <div className="flex items-center gap-2 text-primary font-bold text-sm mb-2">
                      <Palette size={16} />
                      <span>Colors & Typography</span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted">
                      <strong>Typography:</strong> {activeSlide?.typographyDirection}
                    </p>
                    <p className="text-xs leading-relaxed text-muted mt-2">
                      <strong>Color mapping:</strong> {activeSlide?.colorUsage}
                    </p>
                    <p className="text-xs leading-relaxed text-muted mt-2">
                      <strong>Graphics/Icons:</strong> {activeSlide?.iconSuggestions}
                    </p>
                  </div>

                  <div className="bg-surface-mid/40 rounded-lg p-4 border border-line/60 md:col-span-2">
                    <div className="flex items-center gap-2 text-primary font-bold text-sm mb-2">
                      <ImageIcon size={16} />
                      <span>Prompt generated by GPT</span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted italic bg-black/30 p-2.5 rounded border border-line">
                      {activeSlide?.imagePrompt}
                    </p>
                  </div>

                  <div className="bg-surface-mid/40 rounded-lg p-4 border border-line/60 md:col-span-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-primary font-bold text-sm">
                      <ArrowRightLeft size={16} />
                      <span>Transition Idea to Slide {activeSlideIndex + 2}</span>
                    </div>
                    <p className="text-xs font-semibold text-ink">
                      {activeSlide?.transitionIdea || "Final slide CTA execution."}
                    </p>
                  </div>
                </div>

                {/* Actions: Download / Open Image */}
                {activeSlide?.imageUrl && (
                  <div className="mt-5 flex flex-col gap-2.5 w-full">
                    <a
                      className="btn-primary w-full justify-center py-3 font-extrabold text-sm shadow-glow flex items-center gap-2"
                      href={`/api/carousel/slides/${activeSlide.id}/export`}
                      download={`composed-slide-${activeSlide.sortOrder}.png`}
                    >
                      <Download size={16} />
                      Download Composed Slide
                    </a>
                    <div className="flex gap-2 w-full">
                      {activeSlide.imagePath && (
                        <a
                          className="btn-secondary flex-1 justify-center py-2.5 font-bold text-xs"
                          href={`/api/download?path=${encodeURIComponent(activeSlide.imagePath)}`}
                          title="Download Raw Background Image"
                        >
                          <ImageIcon size={14} />
                          Download BG Image
                        </a>
                      )}
                      <a
                        className="btn-secondary px-4 justify-center"
                        href={activeSlide.imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="View Full Size"
                      >
                        <ExternalLink size={14} />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <h3 className="text-xl font-extrabold text-primary">All Slides</h3>
                {batch.slides.map((slide, index) => (
                  <article key={slide.id} className="glass-card rounded-xl border border-line bg-black/25 p-4 shadow-panel">
                    <div className="flex flex-col gap-4 md:flex-row">
                      <div className="grid aspect-square w-full shrink-0 place-items-center overflow-hidden rounded-lg bg-black/35 md:w-40">
                        {slide.imageUrl ? (
                          <img src={slide.imageUrl} alt={slide.slideTitle} className="h-full w-full object-cover" />
                        ) : (
                          <p className="px-3 text-center text-xs text-muted">{slide.errorMessage || "No image yet."}</p>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-extrabold text-primary">Slide {slide.sortOrder} of {batch.slides.length}</p>
                          <span className={`rounded-full px-2 py-1 text-[11px] font-bold ${
                            slide.status === "completed" ? "bg-emerald-500/15 text-emerald-300" : slide.status === "failed" ? "bg-red-500/15 text-red-300" : "bg-primary/15 text-primary"
                          }`}>{slide.status}</span>
                        </div>
                        <h4 className="font-extrabold">{slide.slideTitle}</h4>
                        <p className="text-[11px] font-bold uppercase tracking-wide text-primary">AI slide copy</p>
                        <p className="text-sm text-muted">{slide.mainCopy}</p>
                        <details className="rounded-lg border border-line bg-black/25 p-3">
                          <summary className="cursor-pointer text-xs font-bold text-primary">Prompt generated by GPT</summary>
                          <p className="mt-2 whitespace-pre-wrap text-xs text-muted">{slide.imagePrompt}</p>
                        </details>
                        <div className="flex flex-wrap gap-2">
                          {slide.imageUrl ? (
                            <a className="btn-primary px-3 py-2 text-xs" href={`/api/carousel/slides/${slide.id}/export`} download={`composed-slide-${index + 1}.png`}>
                              <Download size={14} />Download Composed
                            </a>
                          ) : null}
                          {slide.imagePath ? (
                            <a className="btn-secondary px-3 py-2 text-xs" href={`/api/download?path=${encodeURIComponent(slide.imagePath)}`}>
                              <ImageIcon size={14} />Download BG
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-card rounded-xl p-12 text-center text-muted border border-line bg-black/20 flex flex-col items-center justify-center min-h-[480px]">
            <Layers size={48} className="text-primary/30 mb-4" />
            <h3 className="text-xl font-extrabold text-ink mb-2">Generate Your Carousel</h3>
            <p className="max-w-md text-sm text-muted">
              Choose a client, define the topic & parameters, and Influencio AI SMM Tool will construct slide-by-slide copywriting, transitions, layout rules, color locks, and DALL-E image prompts.
            </p>
          </div>
        )}
      </section>
    </form>
  );
}
