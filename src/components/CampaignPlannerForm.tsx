"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Loader2, Send } from "lucide-react";
import { GenerationProcessSteps } from "./GenerationProcessSteps";

type Client = {
  id: string;
  name: string;
  industry: string;
  logoUrl?: string | null;
};

const campaignPlatforms = ["Meta", "Instagram", "Facebook", "Story"];
const organicPlatforms = ["Instagram", "Threads", "X/Twitter", "LinkedIn", "Facebook", "Pinterest"];
const dimensions = ["1:1", "4:5", "9:16", "16:9"];
const tones = ["Premium", "Luxury", "Emotional", "Minimal", "High CTR", "Corporate"];
const organicTones = ["Internet Native", "Creator Native", "Meme Native", "Warm Human", "Playful Expert"];
const objectives = ["Lead generation", "Bookings", "Sales", "Awareness", "Remarketing"];
const organicObjectives = ["Community growth", "Trust building", "Shares and saves", "Comments and conversation", "Follower loyalty"];
const planningStages = [
  "Analysing campaign brief...",
  "Reading client brand kit...",
  "Splitting offers...",
  "Allocating one creative per offer...",
  "Writing hooks and copy...",
  "Applying compliance rules...",
  "Saving editable calendar...",
];
const examplePrompt =
  "Generate 30 image ads for Glow Skin Company: 5 laser ads 3999/- full body laser flat 50% off, 5 hydrafacial + glow treatment 1999/- flat 50% off, 5 ads for weight loss 3499/- flat 50% off upto 5 kg, 5 ads for panchakarma starts from per session 1999/- flat 50% off";

function nextMonthStart() {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + 1);
  return date.toISOString().slice(0, 10);
}

export function CampaignPlannerForm({ clients }: { clients: Client[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [stageIndex, setStageIndex] = useState(0);
  const [mode, setMode] = useState<"campaign" | "organic">("campaign");
  const [selectedPlatforms, setSelectedPlatforms] = useState(campaignPlatforms);
  const [selectedDimensions, setSelectedDimensions] = useState(["1:1", "4:5", "9:16"]);
  const isOrganic = mode === "organic";
  const activePlatforms = isOrganic ? organicPlatforms : campaignPlatforms;
  const activeObjectives = isOrganic ? organicObjectives : objectives;
  const activeTones = isOrganic ? organicTones : tones;

  useEffect(() => {
    if (!loading) {
      setStageIndex(0);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setStageIndex((current) => Math.min(current + 1, planningStages.length - 1));
    }, 3500);
    return () => window.clearInterval(timer);
  }, [loading]);

  function toggle(list: string[], value: string, setter: (items: string[]) => void) {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  function switchMode(nextMode: "campaign" | "organic") {
    setMode(nextMode);
    setSelectedPlatforms(nextMode === "organic" ? organicPlatforms : campaignPlatforms);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    setStageIndex(0);
    const response = await fetch("/api/campaigns/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        clientId: form.get("clientId"),
        prompt: form.get("prompt"),
        totalCreatives: form.get("totalCreatives"),
        startDate: form.get("startDate"),
        endDate: form.get("endDate") || undefined,
        objective: form.get("objective"),
        tone: form.get("tone"),
        complianceNotes: form.get("complianceNotes"),
        platforms: selectedPlatforms,
        dimensions: selectedDimensions,
      }),
    });
    setStageIndex(planningStages.length - 1);
    const data = await response.json().catch(() => ({}));
    setLoading(false);
    if (!response.ok) {
      setError(data.error || "Unable to plan campaign.");
      return;
    }
    router.push(`/campaigns/${data.campaignId}`);
  }

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <section className="glass-card rounded-xl p-5 shadow-panel">
        <h2 className="text-xl font-extrabold text-primary">Campaign Controls</h2>
        <div className="mt-5 grid gap-4">
          <div>
            <label className="label">Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={mode === "campaign" ? "btn-primary justify-center" : "btn-secondary justify-center"} onClick={() => switchMode("campaign")}>
                Campaign Manager
              </button>
              <button type="button" className={mode === "organic" ? "btn-primary justify-center" : "btn-secondary justify-center"} onClick={() => switchMode("organic")}>
                Organic Content Calendar
              </button>
            </div>
          </div>
          <div>
            <label className="label">Client</label>
            <select className="input" name="clientId" required>
              {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Total creatives</label>
            <input className="input" name="totalCreatives" type="number" min="1" max="60" defaultValue="30" />
          </div>
          <div>
            <label className="label">Start date</label>
            <input className="input" name="startDate" type="date" defaultValue={nextMonthStart()} required />
          </div>
          <div>
            <label className="label">End date</label>
            <input className="input" name="endDate" type="date" />
          </div>
          <div>
            <label className="label">Objective</label>
            <select className="input" name="objective" key={mode} defaultValue={isOrganic ? "Community growth" : "Lead generation"}>
              {activeObjectives.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Tone</label>
            <select className="input" name="tone" key={`${mode}-tone`} defaultValue={isOrganic ? "Internet Native" : "High CTR"}>
              {activeTones.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="glass-card rounded-xl p-6 shadow-panel">
          <div className="mb-4 flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/15 text-primary"><CalendarDays size={21} /></div>
            <div>
              <h2 className="text-2xl font-extrabold">{isOrganic ? "Organic Content Calendar" : "Single Prompt Monthly Planner"}</h2>
              <p className="text-sm text-muted">
                {isOrganic
                  ? "Paste one organic brief. The tool creates creator-native, meme-aware, editable content rows before image generation."
                  : "Paste your offer brief once. The tool creates a full editable calendar before image generation."}
              </p>
            </div>
          </div>
          <label className="label">{isOrganic ? "Organic content brief" : "Campaign prompt"}</label>
          <textarea
            className="input min-h-56"
            name="prompt"
            key={`${mode}-prompt`}
            defaultValue={
              isOrganic
                ? "Create an organic content calendar that makes this brand feel culturally aware, creator-native, meme-friendly, emotionally engaging, community-driven, and genuinely worth following. Avoid ads, hard selling, heavy branding, and corporate marketing tone."
                : examplePrompt
            }
            required
          />
          <div className="mt-4">
            <label className="label">{isOrganic ? "Organic guardrails" : "Compliance notes"}</label>
            <textarea
              className="input min-h-20"
              name="complianceNotes"
              key={`${mode}-notes`}
              defaultValue={
                isOrganic
                  ? "Never sound like an advertisement. Avoid hard CTAs, sales banners, excessive logos, stock-photo visuals, and forced product mentions."
                  : "Avoid guaranteed medical results, unrealistic before-after claims, and unsupported body transformation promises."
              }
            />
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="glass-card rounded-xl p-5 shadow-panel">
            <h3 className="mb-3 font-extrabold text-primary">Platforms</h3>
            <div className="grid grid-cols-2 gap-2">
              {activePlatforms.map((platform) => (
                <label key={platform} className="flex items-center gap-2 rounded-lg border border-line bg-surface-low px-3 py-2 text-sm font-semibold">
                  <input type="checkbox" checked={selectedPlatforms.includes(platform)} onChange={() => toggle(selectedPlatforms, platform, setSelectedPlatforms)} />
                  {platform}
                </label>
              ))}
            </div>
          </div>
          <div className="glass-card rounded-xl p-5 shadow-panel">
            <h3 className="mb-3 font-extrabold text-primary">Dimensions</h3>
            <div className="grid grid-cols-2 gap-2">
              {dimensions.map((dimension) => (
                <label key={dimension} className="flex items-center gap-2 rounded-lg border border-line bg-surface-low px-3 py-2 text-sm font-semibold">
                  <input type="checkbox" checked={selectedDimensions.includes(dimension)} onChange={() => toggle(selectedDimensions, dimension, setSelectedDimensions)} />
                  {dimension}
                </label>
              ))}
            </div>
          </div>
        </div>

        <p className="rounded-lg border border-line bg-surface-low px-4 py-3 text-sm text-muted">
          {isOrganic
            ? "Organic mode activates AI-assisted strategy cues, reasoning, trend pattern analysis, audience psychology, growth direction, and platform adaptation layers."
            : "AI planning may take 20-60 seconds for detailed monthly campaigns. It will use only the selected client's saved brand assets."}
        </p>
        {loading ? (
          <>
            <GenerationProcessSteps currentStep={Math.min(2, Math.max(0, Math.floor(stageIndex / 2)))} />
            <div className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-bold text-primary">
              {planningStages[stageIndex]}
            </div>
          </>
        ) : null}
        {error ? <p className="rounded-lg border border-red-500/30 bg-red-950/40 px-3 py-2 text-sm font-semibold text-red-200">{error}</p> : null}
        <button className="btn-primary w-full py-3" disabled={loading || !selectedPlatforms.length || !selectedDimensions.length || !clients.length}>
          {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
          {loading ? (isOrganic ? "AI is building organic calendar..." : "AI is analysing campaign...") : isOrganic ? "Create Organic Content Calendar" : "Create Monthly Campaign Plan"}
        </button>
      </section>
    </form>
  );
}
