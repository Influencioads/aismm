"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarClock, CheckCircle2, Loader2, RefreshCcw, Save, Wand2 } from "lucide-react";

type ClientSetting = {
  enabled: boolean;
  monthlyQuantity: number;
  platforms: string[];
  dimensions: string[];
  carouselSlideCount: number;
  standingOrganicBrief: string;
  engagementLeadGoal: string;
};

type SmmClient = {
  id: string;
  name: string;
  industry: string;
  active: boolean;
  ready: boolean;
  readyReasons: string[];
  settings: ClientSetting;
};

type RunCreative = {
  id: string;
  sortOrder: number;
  calendarDate: string;
  headline: string;
  platform: string;
  dimension: string;
  assetFormat: string;
  status: string;
  imagePath?: string | null;
  carouselSlideCount?: number | null;
};

type RunClient = {
  id: string;
  status: string;
  skippedReason?: string | null;
  singleImageCount: number;
  carouselCount: number;
  client: { id: string; name: string; industry: string };
  campaign?: {
    id: string;
    title: string;
    status: string;
    creatives: RunCreative[];
  } | null;
};

type SmmRun = {
  id: string;
  contentMonth: string;
  status: string;
  approvedAt?: string | null;
  totalCostUsd: string;
  clients: RunClient[];
} | null;

const platforms = ["Instagram", "Facebook", "LinkedIn", "Pinterest", "Threads", "X/Twitter"];
const dimensions = ["1:1", "4:5", "9:16", "16:9"];

function statusClass(status: string) {
  if (status === "completed") return "bg-emerald-500/15 text-emerald-300";
  if (status === "failed") return "bg-red-500/15 text-red-300";
  if (status === "skipped") return "bg-amber-500/15 text-amber-200";
  if (status === "generating" || status === "approved") return "bg-primary/15 text-primary";
  return "bg-surface-mid text-muted";
}

export function SmmAgentDashboard({ clients, latestRun }: { clients: SmmClient[]; latestRun: SmmRun }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");

  async function createMonthlyRun() {
    setBusy("monthly");
    const response = await fetch("/api/smm-agent/runs/monthly", { method: "POST" });
    const data = await response.json().catch(() => ({}));
    setBusy("");
    if (!response.ok) {
      alert(data.error || "Unable to create AI SMM monthly run.");
      return;
    }
    router.refresh();
  }

  async function approveAndGenerate() {
    if (!latestRun) return;
    if (!confirm("Approve all planned client calendars and start ChatGPT prompt writing + GPT image generation now?")) return;
    setBusy("approve");
    const response = await fetch(`/api/smm-agent/runs/${latestRun.id}/approve-and-generate`, { method: "POST" });
    const data = await response.json().catch(() => ({}));
    setBusy("");
    if (!response.ok) {
      alert(data.error || "Unable to approve and generate AI SMM run.");
      return;
    }
    router.refresh();
  }

  async function retryFailed() {
    if (!latestRun) return;
    setBusy("retry");
    const response = await fetch(`/api/smm-agent/runs/${latestRun.id}/retry-failed`, { method: "POST" });
    const data = await response.json().catch(() => ({}));
    setBusy("");
    if (!response.ok) {
      alert(data.error || "Unable to retry failed AI SMM generation.");
      return;
    }
    router.refresh();
  }

  async function saveSettings(event: React.FormEvent<HTMLFormElement>, clientId: string) {
    event.preventDefault();
    setBusy(clientId);
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/smm-agent/settings/${clientId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        active: form.get("active") === "on",
        enabled: form.get("enabled") === "on",
        monthlyQuantity: Number(form.get("monthlyQuantity")),
        platforms: form.getAll("platforms").map(String),
        dimensions: form.getAll("dimensions").map(String),
        carouselSlideCount: Number(form.get("carouselSlideCount")),
        standingOrganicBrief: String(form.get("standingOrganicBrief") || ""),
        engagementLeadGoal: String(form.get("engagementLeadGoal") || ""),
      }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy("");
    if (!response.ok) {
      alert(data.error || "Unable to save AI SMM settings.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <div className="glass-card rounded-xl p-5 shadow-panel">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/15 text-primary">
              <CalendarClock size={22} />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-primary">Monthly Agent Run</h2>
              <p className="text-sm text-muted">AI plans strategy and writes prompts. GPT generates after approval.</p>
            </div>
          </div>
          <div className="mt-5 space-y-3 text-sm text-muted">
            <p>Runs are intended for the 5th of every month at 09:00 Asia/Calcutta and create the next month calendar.</p>
            <p>Image generation stays blocked until this page approves the run.</p>
          </div>
          <div className="mt-5 grid gap-3">
            <button className="btn-primary justify-center" disabled={Boolean(busy)} onClick={createMonthlyRun}>
              {busy === "monthly" ? <Loader2 className="animate-spin" size={18} /> : <Wand2 size={18} />}
              Create Monthly Calendar Run
            </button>
            {latestRun ? (
              <>
                <button className="btn-secondary justify-center" disabled={Boolean(busy) || Boolean(latestRun.approvedAt)} onClick={approveAndGenerate}>
                  {busy === "approve" ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
                  Approve All & Generate
                </button>
                <button className="btn-secondary justify-center" disabled={Boolean(busy) || !latestRun.approvedAt} onClick={retryFailed}>
                  {busy === "retry" ? <Loader2 className="animate-spin" size={18} /> : <RefreshCcw size={18} />}
                  Retry Failed
                </button>
              </>
            ) : null}
          </div>
        </div>

        <div className="glass-card rounded-xl p-5 shadow-panel">
          <h2 className="text-xl font-extrabold text-primary">Latest Run</h2>
          {latestRun ? (
            <div className="mt-4 grid gap-4 md:grid-cols-4">
              <div className="rounded-lg border border-line bg-surface-low p-4">
                <p className="text-xs font-bold text-muted">Content month</p>
                <p className="mt-1 text-2xl font-extrabold">{latestRun.contentMonth}</p>
              </div>
              <div className="rounded-lg border border-line bg-surface-low p-4">
                <p className="text-xs font-bold text-muted">Status</p>
                <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusClass(latestRun.status)}`}>{latestRun.status}</span>
              </div>
              <div className="rounded-lg border border-line bg-surface-low p-4">
                <p className="text-xs font-bold text-muted">Clients</p>
                <p className="mt-1 text-2xl font-extrabold">{latestRun.clients.length}</p>
              </div>
              <div className="rounded-lg border border-line bg-surface-low p-4">
                <p className="text-xs font-bold text-muted">Cost</p>
                <p className="mt-1 text-2xl font-extrabold">${Number(latestRun.totalCostUsd).toFixed(2)}</p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">No AI SMM runs yet.</p>
          )}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        {clients.map((client) => (
          <form key={client.id} onSubmit={(event) => saveSettings(event, client.id)} className="glass-card rounded-xl p-5 shadow-panel">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold">{client.name}</h3>
                <p className="text-sm text-muted">{client.industry}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${client.ready ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-200"}`}>
                {client.ready ? "ready" : "needs setup"}
              </span>
            </div>
            {client.readyReasons.length ? <p className="mb-4 text-xs font-semibold text-amber-200">{client.readyReasons.join(" ")}</p> : null}
            <div className="grid gap-4 md:grid-cols-2">
              <label className="flex items-center gap-2 text-sm font-bold">
                <input name="active" type="checkbox" defaultChecked={client.active} />
                Active client
              </label>
              <label className="flex items-center gap-2 text-sm font-bold">
                <input name="enabled" type="checkbox" defaultChecked={client.settings.enabled} />
                AI SMM enabled
              </label>
              <div>
                <label className="label">Monthly quantity</label>
                <input className="input" name="monthlyQuantity" type="number" min="1" max="60" defaultValue={client.settings.monthlyQuantity} />
              </div>
              <div>
                <label className="label">Carousel slides</label>
                <input className="input" name="carouselSlideCount" type="number" min="3" max="10" defaultValue={client.settings.carouselSlideCount} />
              </div>
              <div>
                <label className="label">Platforms</label>
                <div className="grid grid-cols-2 gap-2">
                  {platforms.map((platform) => (
                    <label key={platform} className="flex items-center gap-2 rounded-lg border border-line bg-surface-low px-3 py-2 text-xs font-bold">
                      <input name="platforms" type="checkbox" value={platform} defaultChecked={client.settings.platforms.includes(platform)} />
                      {platform}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">Dimensions</label>
                <div className="grid grid-cols-2 gap-2">
                  {dimensions.map((dimension) => (
                    <label key={dimension} className="flex items-center gap-2 rounded-lg border border-line bg-surface-low px-3 py-2 text-xs font-bold">
                      <input name="dimensions" type="checkbox" value={dimension} defaultChecked={client.settings.dimensions.includes(dimension)} />
                      {dimension}
                    </label>
                  ))}
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="label">Engagement / lead goal</label>
                <input className="input" name="engagementLeadGoal" defaultValue={client.settings.engagementLeadGoal} />
              </div>
              <div className="md:col-span-2">
                <label className="label">Standing organic brief</label>
                <textarea className="input min-h-28" name="standingOrganicBrief" defaultValue={client.settings.standingOrganicBrief} />
              </div>
            </div>
            <button className="btn-secondary mt-4" disabled={busy === client.id}>
              {busy === client.id ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
              Save AI SMM Settings
            </button>
          </form>
        ))}
      </section>

      {latestRun ? (
        <section className="space-y-5">
          <h2 className="text-2xl font-extrabold text-primary">Run Review</h2>
          {latestRun.clients.map((item) => (
            <article key={item.id} className="glass-card rounded-xl p-5 shadow-panel">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-extrabold">{item.client.name}</h3>
                  <p className="text-sm text-muted">
                    {item.singleImageCount} single images &middot; {item.carouselCount} carousels
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass(item.status)}`}>{item.status}</span>
                  {item.campaign ? <Link className="btn-secondary px-3 py-2 text-xs" href={`/campaigns/${item.campaign.id}`}>Edit calendar</Link> : null}
                </div>
              </div>
              {item.skippedReason ? <p className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">{item.skippedReason}</p> : null}
              {item.campaign ? (
                <div className="overflow-auto rounded-lg border border-line">
                  <table className="w-full min-w-[950px] bg-surface-low text-sm">
                    <thead className="bg-primary text-left text-white">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Format</th>
                        <th className="px-3 py-2">Platform</th>
                        <th className="px-3 py-2">Headline</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {item.campaign.creatives.slice(0, 12).map((creative) => (
                        <tr key={creative.id} className="border-b border-line/60">
                          <td className="px-3 py-2 font-bold">{creative.sortOrder}</td>
                          <td className="px-3 py-2">{creative.calendarDate}</td>
                          <td className="px-3 py-2">{creative.assetFormat === "carousel" ? `carousel (${creative.carouselSlideCount || 5})` : "single image"}</td>
                          <td className="px-3 py-2">{creative.platform} &middot; {creative.dimension}</td>
                          <td className="px-3 py-2">{creative.headline}</td>
                          <td className="px-3 py-2"><span className={`rounded-full px-2 py-1 text-[11px] font-bold ${statusClass(creative.status)}`}>{creative.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {item.campaign.creatives.length > 12 ? <p className="px-3 py-2 text-xs text-muted">Showing first 12 rows. Open the editable calendar for the full month.</p> : null}
                </div>
              ) : null}
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}
