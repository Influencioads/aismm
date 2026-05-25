"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, Pause, Play, RefreshCcw, Save, Square, Wand2 } from "lucide-react";
import { GenerationProcessSteps } from "./GenerationProcessSteps";

type OrganicMeta = {
  dayNumber: number;
  contentType: string;
  contentTheme: string;
  contentObjective: string;
  emotionalTrigger: string;
  hook: string;
  captionDirection: string;
  memeReferenceFormat: string;
  audiencePsychologyAngle: string;
  engagementGoal: string;
  visualDirection: string;
  imageGenerationPrompt: string;
  formatRecommendation: string;
  trendRelevance: string;
  viralProbabilityReasoning: string;
  bestPostingTiming: string;
  communityInteractionAngle: string;
  commentBaitStrategy: string;
  saveShareTrigger: string;
  culturalRelevanceLayer: string;
};

type CampaignCreative = {
  id: string;
  sortOrder: number;
  calendarDate: string;
  offerBucket: string;
  treatmentName?: string | null;
  priceText?: string | null;
  originalPriceText?: string | null;
  discountText?: string | null;
  visualDirection?: string | null;
  platform: string;
  purpose: string;
  dimension: string;
  funnelStage: string;
  hookAngle: string;
  headline: string;
  subheadline?: string | null;
  cta?: string | null;
  offer?: string | null;
  caption?: string | null;
  primaryText?: string | null;
  aiAdCopy?: any;
  gptImagePrompt?: string | null;
  aiWorkflowMeta?: any;
  organicMeta?: OrganicMeta | null | any;
  status: string;
  errorMessage?: string | null;
  imagePath?: string | null;
};

type Campaign = {
  id: string;
  mode?: string | null;
  status: string;
  controlStatus: string;
  totalCostUsd: string;
  creatives: CampaignCreative[];
};

function statusClass(status: string) {
  if (status === "completed") return "bg-emerald-500/15 text-emerald-300";
  if (status === "failed") return "bg-red-500/15 text-red-300";
  if (status === "generating") return "bg-primary/15 text-primary";
  if (status === "paused") return "bg-amber-500/15 text-amber-200";
  if (status === "stopped") return "bg-red-500/15 text-red-300";
  return "bg-surface-mid text-muted";
}

export function CampaignDetailClient({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [rows, setRows] = useState(campaign.creatives);
  const [campaignStatus, setCampaignStatus] = useState(campaign.status);
  const [controlStatus, setControlStatus] = useState(campaign.controlStatus);
  const isOrganic = campaign.mode === "organic";
  const failedCount = rows.filter((row) => row.status === "failed").length;
  const isGenerating = campaignStatus === "generating" || rows.some((row) => row.status === "generating");
  const canResume = ["paused", "stopped"].includes(campaignStatus) || ["paused", "stopped"].includes(controlStatus);

  const [fakeStep, setFakeStep] = useState(2);

  useEffect(() => {
    if (isGenerating) {
      setFakeStep(2);
      const timer = setTimeout(() => setFakeStep(3), 2500);
      return () => clearTimeout(timer);
    } else {
      setFakeStep(2);
    }
  }, [isGenerating]);

  let currentStep = 2; // AI copy is already done from planning phase
  if (isGenerating) {
    currentStep = fakeStep;
  } else if (rows.some((row) => Boolean(row.imagePath))) {
    currentStep = 4;
  } else if (rows.length === 0) {
    currentStep = 0;
  }

  async function runAction(path: string, label: string) {
    setBusy(label);
    if (label === "pause") {
      setCampaignStatus("paused");
      setControlStatus("paused");
    }
    if (label === "stop") {
      setCampaignStatus("stopped");
      setControlStatus("stopping");
    }
    if (label === "resume" || label === "generate" || label === "retry") {
      setCampaignStatus("generating");
      setControlStatus("idle");
    }
    const response = await fetch(path, { method: "POST" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      alert(data.error || "Campaign action failed.");
    } else if (data.status) {
      setCampaignStatus(data.status === "stopping" ? "stopped" : data.status);
      setControlStatus(data.status);
    }
    setBusy("");
    router.refresh();
  }

  async function saveRow(row: CampaignCreative) {
    setBusy(row.id);
    const response = await fetch(`/api/campaigns/${campaign.id}/creatives/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(row),
    });
    setBusy("");
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      alert(data.error || "Unable to save row.");
      return;
    }
    router.refresh();
  }

  function updateRow(id: string, key: string, value: string) {
    setRows((items) =>
      items.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item };
        if (key.startsWith("organicMeta.")) {
          const metaKey = key.split(".")[1];
          updated.organicMeta = {
            ...((updated.organicMeta as any) || {}),
            [metaKey]: value,
          };
          if (metaKey === "formatRecommendation") updated.funnelStage = value;
          if (metaKey === "emotionalTrigger") updated.hookAngle = value;
          if (metaKey === "engagementGoal") updated.cta = value;
        } else {
          (updated as any)[key] = value;
          if (isOrganic && updated.organicMeta) {
            if (key === "funnelStage") {
              updated.organicMeta = { ...updated.organicMeta, formatRecommendation: value };
            }
            if (key === "hookAngle") {
              updated.organicMeta = { ...updated.organicMeta, emotionalTrigger: value };
            }
            if (key === "cta") {
              updated.organicMeta = { ...updated.organicMeta, engagementGoal: value };
            }
          }
        }
        return updated;
      })
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className={`rounded-full px-3 py-2 text-sm font-extrabold ${statusClass(campaignStatus)}`}>
          {isOrganic ? "Organic calendar" : "Campaign"}: {campaignStatus}
        </span>
        <button className="btn-primary" disabled={Boolean(busy)} onClick={() => runAction(`/api/campaigns/${campaign.id}/generate`, "generate")}>
          {busy === "generate" ? <Loader2 className="animate-spin" size={17} /> : <Wand2 size={17} />}
          {isOrganic ? "Generate All Organic Creatives" : "Generate All Creatives"}
        </button>
        <button className="btn-secondary" disabled={Boolean(busy) || !isGenerating} onClick={() => runAction(`/api/campaigns/${campaign.id}/pause`, "pause")}>
          {busy === "pause" ? <Loader2 className="animate-spin" size={17} /> : <Pause size={17} />}
          Pause
        </button>
        <button
          className="btn-secondary"
          disabled={Boolean(busy) || !isGenerating}
          onClick={() => {
            if (confirm(`Stop this ${isOrganic ? "organic calendar" : "campaign"} generation and mark remaining ungenerated rows as stopped?`)) {
              runAction(`/api/campaigns/${campaign.id}/stop`, "stop");
            }
          }}
        >
          {busy === "stop" ? <Loader2 className="animate-spin" size={17} /> : <Square size={17} />}
          Stop
        </button>
        <button className="btn-secondary" disabled={Boolean(busy) || !canResume} onClick={() => runAction(`/api/campaigns/${campaign.id}/resume`, "resume")}>
          {busy === "resume" ? <Loader2 className="animate-spin" size={17} /> : <Play size={17} />}
          Resume
        </button>
        <button className="btn-secondary" disabled={Boolean(busy) || !failedCount} onClick={() => runAction(`/api/campaigns/${campaign.id}/retry`, "retry")}>
          {busy === "retry" ? <Loader2 className="animate-spin" size={17} /> : <RefreshCcw size={17} />}
          Retry Failed ({failedCount})
        </button>
      </div>
      <p className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-bold text-primary">
        {isOrganic
          ? "Organic mode: entertain before selling. Prioritize shares, saves, comments, trust, cultural fluency, and subtle brand integration."
          : "One creative = one offer only. Each row should promote one treatment, one price set, and one CTA."}
      </p>
      <GenerationProcessSteps currentStep={currentStep} complete={rows.some((row) => Boolean(row.imagePath)) && !isGenerating} />

      <div className="overflow-auto rounded-xl border border-line shadow-panel">
        <table className="w-full min-w-[2100px] bg-surface-low/90 text-sm">
          <thead className="bg-primary text-left text-white">
            <tr>
              <th className="px-3 py-3">#</th>
              <th className="px-3 py-3">Date</th>
              <th className="px-3 py-3">Purpose</th>
              <th className="px-3 py-3">Platform</th>
              <th className="px-3 py-3">Dimension</th>
              <th className="px-3 py-3">{isOrganic ? "Content" : "Offer"}</th>
              <th className="px-3 py-3">{isOrganic ? "Format" : "Funnel"}</th>
              <th className="px-3 py-3">{isOrganic ? "Emotion" : "Hook"}</th>
              <th className="px-3 py-3">Ad copy generated by AI</th>
              <th className="px-3 py-3">Prompt generated by GPT</th>
              <th className="px-3 py-3">{isOrganic ? "Engagement" : "CTA"}</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const locked = row.status === "completed";
              return (
                <tr key={row.id} className="border-b border-line/70 align-top">
                  <td className="px-3 py-3 font-bold">{row.sortOrder}</td>
                  <td className="px-3 py-3"><input className="input w-36" type="date" disabled={locked} value={row.calendarDate} onChange={(event) => updateRow(row.id, "calendarDate", event.target.value)} /></td>
                  <td className="px-3 py-3"><input className="input w-44" disabled={locked} value={row.purpose} onChange={(event) => updateRow(row.id, "purpose", event.target.value)} /></td>
                  <td className="px-3 py-3"><input className="input w-32" disabled={locked} value={row.platform} onChange={(event) => updateRow(row.id, "platform", event.target.value)} /></td>
                  <td className="px-3 py-3"><input className="input w-24" disabled={locked} value={row.dimension} onChange={(event) => updateRow(row.id, "dimension", event.target.value)} /></td>
                  <td className="px-3 py-3">
                    <input className="input w-48 font-bold" disabled={locked} value={row.offerBucket} onChange={(event) => updateRow(row.id, "offerBucket", event.target.value)} />
                    {isOrganic ? (
                      <p className="mt-1 max-w-56 text-xs text-muted">{row.organicMeta?.contentTheme}</p>
                    ) : (
                      <p className="mt-1 max-w-48 text-xs text-muted">
                        {[row.priceText, row.originalPriceText ? `Original ${row.originalPriceText}` : null, row.discountText].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3"><input className="input w-36" disabled={locked} value={isOrganic ? row.organicMeta?.formatRecommendation || row.funnelStage : row.funnelStage} onChange={(event) => updateRow(row.id, isOrganic ? "organicMeta.formatRecommendation" : "funnelStage", event.target.value)} /></td>
                  <td className="px-3 py-3"><input className="input w-44" disabled={locked} value={isOrganic ? row.organicMeta?.emotionalTrigger || row.hookAngle : row.hookAngle} onChange={(event) => updateRow(row.id, isOrganic ? "organicMeta.emotionalTrigger" : "hookAngle", event.target.value)} /></td>
                  <td className="px-3 py-3">
                    <input className="input w-56" disabled={locked} value={row.headline} onChange={(event) => updateRow(row.id, "headline", event.target.value)} />
                    <p className="mt-1 max-w-72 whitespace-pre-wrap text-xs text-muted">
                      {row.aiAdCopy ? JSON.stringify(row.aiAdCopy, null, 2) : [row.subheadline, row.caption, row.primaryText].filter(Boolean).join("\n")}
                    </p>
                    {isOrganic ? <p className="mt-1 max-w-xs text-xs text-muted">{row.organicMeta?.commentBaitStrategy}</p> : null}
                    {row.errorMessage ? <p className="mt-1 max-w-xs text-xs text-red-300">{row.errorMessage}</p> : null}
                  </td>
                  <td className="px-3 py-3">
                    <textarea className="input h-28 w-80 text-xs" disabled value={row.gptImagePrompt || "Generated when image creation starts."} readOnly />
                  </td>
                  <td className="px-3 py-3">
                    <input className="input w-44" disabled={locked} value={isOrganic ? row.organicMeta?.engagementGoal || "" : row.cta || ""} onChange={(event) => updateRow(row.id, isOrganic ? "organicMeta.engagementGoal" : "cta", event.target.value)} />
                    {isOrganic ? <p className="mt-1 max-w-xs text-xs text-muted">{row.organicMeta?.saveShareTrigger}</p> : null}
                  </td>
                  <td className="px-3 py-3"><span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass(row.status)}`}>{row.status}</span></td>
                  <td className="px-3 py-3">
                    {row.imagePath ? (
                      <a className="btn-secondary px-3" href={`/api/download?path=${encodeURIComponent(row.imagePath)}`}><Download size={16} /></a>
                    ) : (
                      <button className="btn-secondary px-3" disabled={locked || busy === row.id} onClick={() => saveRow(row)}>
                        {busy === row.id ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
