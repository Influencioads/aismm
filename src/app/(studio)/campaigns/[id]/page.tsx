import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignDetailClient } from "@/components/CampaignDetailClient";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";


type StrategyPlan = {
  summary?: string;
  offerBuckets?: Array<{
    name: string;
    count: number;
    offer: string;
    priceText?: string | null;
    originalPriceText?: string | null;
    discountText?: string | null;
  }>;
  sharedVisualStyle?: string;
  oneOfferRule?: string;
  brandAssetsUsed?: {
    clientName?: string;
    logoUsed?: boolean;
    colors?: string[];
    fonts?: string[];
    phoneNumbers?: string[];
    locations?: string[];
  };
  audienceSegments?: string[];
  funnelMix?: string[];
  ctaStrategy?: string;
  complianceGuardrails?: string[];
  ideationApplied?: string[];
  warnings?: string[];
  activatedLayers?: string[];
  researchSummary?: string[];
  trendSignals?: string[];
  viralityGuardrails?: string[];
  researchNotes?: string;
};

export default async function CampaignDetailPage({ params }: { params: { id: string } }) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: params.id },
    include: {
      client: true,
      creatives: { include: { creativeGeneration: true }, orderBy: { sortOrder: "asc" } },
    },
  });
  if (!campaign) notFound();

  const isOrganic = campaign.calendarMode === "organic";
  const strategy = campaign.strategyPlan as StrategyPlan | null;
  const completed = campaign.creatives.filter((creative) => creative.status === "completed").length;
  const failed = campaign.creatives.filter((creative) => creative.status === "failed").length;
  const serialized = {
    id: campaign.id,
    mode: campaign.calendarMode,
    status: campaign.status,
    controlStatus: campaign.controlStatus,
    totalCostUsd: campaign.totalCostUsd.toString(),
    creatives: campaign.creatives.map((creative) => ({
      id: creative.id,
      sortOrder: creative.sortOrder,
      calendarDate: creative.calendarDate.toISOString().slice(0, 10),
      offerBucket: creative.offerBucket,
      treatmentName: creative.treatmentName,
      priceText: creative.priceText,
      originalPriceText: creative.originalPriceText,
      discountText: creative.discountText,
      visualDirection: creative.visualDirection,
      platform: creative.platform,
      purpose: creative.purpose,
      dimension: creative.dimension,
      funnelStage: creative.funnelStage,
      hookAngle: creative.hookAngle,
      headline: creative.headline,
      subheadline: creative.subheadline,
      cta: creative.cta,
      offer: creative.offer,
      caption: creative.caption,
      primaryText: creative.primaryText,
      aiAdCopy: creative.aiAdCopy,
      gptImagePrompt: creative.gptImagePrompt,
      aiWorkflowMeta: creative.aiWorkflowMeta,
      organicMeta: creative.organicMeta,
      status: creative.status,
      errorMessage: creative.errorMessage,
      imagePath: creative.creativeGeneration?.imagePath || null,
    })),
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <Link href="/campaigns" className="text-sm font-bold text-primary">Back to campaigns</Link>
          <h1 className="mt-2 text-4xl font-extrabold text-primary">{campaign.title}</h1>
          <p className="mt-2 text-muted">{campaign.client.name} · {campaign.objective} · {campaign.totalCreatives} creatives</p>
        </div>
        <div className="flex gap-3 text-sm font-bold">
          <span className="rounded-full bg-emerald-500/15 px-3 py-2 text-emerald-300">Completed {completed}</span>
          <span className="rounded-full bg-red-500/15 px-3 py-2 text-red-300">Failed {failed}</span>
          <span className="rounded-full bg-primary/15 px-3 py-2 text-primary">${Number(campaign.totalCostUsd).toFixed(2)}</span>
        </div>
      </div>

      <section className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="glass-card rounded-xl p-5 shadow-panel">
          <h2 className="mb-3 text-xl font-extrabold">
            {isOrganic ? "Organic Content Intelligence Plan" : "Monthly Campaign Strategy Plan"}
          </h2>
          <p className="text-sm leading-relaxed text-muted">{strategy?.summary || "Strategy summary unavailable."}</p>
          {isOrganic && strategy?.activatedLayers?.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {strategy.activatedLayers.map((layer) => (
                <span key={layer} className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{layer}</span>
              ))}
            </div>
          ) : null}
          {strategy?.oneOfferRule ? (
            <p className="mt-3 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm font-bold text-primary">
              {strategy.oneOfferRule}
            </p>
          ) : null}
          {strategy?.sharedVisualStyle ? (
            <p className="mt-3 text-sm leading-relaxed text-muted">Shared visual style: {strategy.sharedVisualStyle}</p>
          ) : null}
          {strategy?.brandAssetsUsed ? (
            <div className="mt-3 rounded-lg border border-line bg-surface-low p-3 text-sm text-muted">
              <p className="font-bold text-primary">Brand assets used</p>
              <p>Logo: {strategy.brandAssetsUsed.logoUsed ? "Uploaded client logo" : "Not used"}</p>
              <p>Colors: {strategy.brandAssetsUsed.colors?.join(", ") || "Saved brand colors only"}</p>
              <p>Fonts: {strategy.brandAssetsUsed.fonts?.join(", ") || "Saved brand fonts only"}</p>
            </div>
          ) : null}
          {strategy?.researchNotes ? (
            <div className="mt-3 rounded-lg border border-line bg-surface-low p-3 text-sm text-muted">
              <p className="font-bold text-primary">AI Brand Research Notes</p>
              <p className="mt-1 leading-relaxed">{strategy.researchNotes}</p>
            </div>
          ) : null}
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {strategy?.offerBuckets?.map((bucket) => (
              <div key={bucket.name} className="rounded-lg border border-line bg-surface-low p-4">
                <p className="font-bold text-primary">{bucket.name}</p>
                <p className="text-sm text-muted">{bucket.count} creatives · {bucket.offer}</p>
                <p className="mt-1 text-xs text-muted">
                  {[bucket.priceText, bucket.originalPriceText ? `Original ${bucket.originalPriceText}` : null, bucket.discountText].filter(Boolean).join(" · ")}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div className="glass-card rounded-xl p-5 shadow-panel">
          <h2 className="mb-3 text-xl font-extrabold">{isOrganic ? "Organic Guardrails" : "Guardrails"}</h2>
          <div className="space-y-3 text-sm text-muted">
            {strategy?.complianceGuardrails?.map((item) => <p key={item}>{item}</p>)}
            {strategy?.ideationApplied?.length ? <p className="font-bold text-primary">Client Ideation Applied</p> : null}
            {strategy?.ideationApplied?.map((item) => <p key={item}>{item}</p>)}
            {strategy?.warnings?.map((item) => <p key={item} className="text-amber-200">{item}</p>)}
            {isOrganic && strategy?.researchSummary?.length ? <p className="font-bold text-primary">Organic Intelligence</p> : null}
            {isOrganic ? strategy?.researchSummary?.map((item) => <p key={item}>{item}</p>) : null}
            {isOrganic ? strategy?.trendSignals?.map((item) => <p key={item}>Trend signal: {item}</p>) : null}
            {isOrganic ? strategy?.viralityGuardrails?.map((item) => <p key={item}>{item}</p>) : null}
            <p className="font-semibold text-primary">{strategy?.ctaStrategy}</p>
          </div>
        </div>
      </section>

      <CampaignDetailClient campaign={serialized} />
    </div>
  );
}
