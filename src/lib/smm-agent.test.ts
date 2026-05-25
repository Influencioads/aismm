import { describe, expect, it } from "vitest";
import { buildOrganicContentCalendar } from "./organic-content-calendar";
import {
  DEFAULT_SMM_AGENT_SETTINGS,
  allocateSmmContentFormats,
  applySmmAssetFormats,
  buildSmmAgentWorkflowMeta,
  getNextSmmContentMonth,
  isSmmClientReady,
  resolveSmmClientSettings,
} from "./smm-agent";

const readyClient = {
  active: true,
  logoUrl: "/uploads/logo.png",
  brandColors: ["#07070B", "#FF2DAA"],
  fonts: ["Inter", "Playfair Display"],
  guidelinesText: "Premium, human, brand-safe organic content.",
};

const planInput = {
  clientName: "Glow Skin",
  clientIndustry: "Cosmetology Clinic",
  prompt: "Create an organic calendar that grows trust, saves, shares, comments, and soft leads.",
  totalCreatives: 30,
  startDate: "2026-06-01",
  objective: "Community growth and lead trust",
  platforms: ["Instagram", "Facebook"],
  dimensions: ["4:5", "1:1"],
  tone: "Creator Native",
  complianceNotes: "Avoid hard selling and guaranteed medical claims.",
};

describe("AI SMM agent planning helpers", () => {
  it("plans the next content month using Asia/Calcutta calendar dates", () => {
    expect(getNextSmmContentMonth(new Date("2026-05-24T17:30:00.000Z"))).toBe("2026-06");
    expect(getNextSmmContentMonth(new Date("2026-12-05T03:30:00.000Z"))).toBe("2027-01");
  });

  it("uses enabled per-client defaults when no saved setting exists", () => {
    expect(resolveSmmClientSettings(null)).toEqual(DEFAULT_SMM_AGENT_SETTINGS);
  });

  it("requires active clients with complete brand assets and guidelines", () => {
    expect(isSmmClientReady(readyClient, true)).toEqual({ ready: true, reasons: [] });

    expect(
      isSmmClientReady(
        {
          ...readyClient,
          active: false,
          logoUrl: null,
          brandColors: [],
          fonts: [],
          guidelinesText: "",
        },
        false,
      ),
    ).toEqual({
      ready: false,
      reasons: [
        "Client is inactive.",
        "Client logo URL is missing.",
        "Uploaded client logo asset is missing.",
        "Brand colors are missing.",
        "Brand fonts are missing.",
        "Brand guidelines are missing.",
      ],
    });
  });

  it("allocates an 80 percent single-image and 20 percent carousel monthly mix", () => {
    const allocation = allocateSmmContentFormats(30);

    expect(allocation.singleImageCount).toBe(24);
    expect(allocation.carouselCount).toBe(6);
    expect(allocation.formats).toHaveLength(30);
    expect(allocation.formats.filter((format) => format === "carousel")).toHaveLength(6);
    expect(allocation.formats.map((format, index) => (format === "carousel" ? index + 1 : null)).filter(Boolean)).toEqual([
      5,
      10,
      15,
      20,
      25,
      30,
    ]);
  });

  it("marks planned organic rows with SMM asset format metadata before AI enrichment", () => {
    const basePlan = buildOrganicContentCalendar(planInput);
    const plan = applySmmAssetFormats(basePlan, { monthlyQuantity: 30, carouselSlideCount: 5 });
    const carouselRows = plan.creatives.filter((creative) => creative.assetFormat === "carousel");

    expect(carouselRows).toHaveLength(6);
    expect(plan.creatives.filter((creative) => creative.assetFormat === "single_image")).toHaveLength(24);
    expect(carouselRows.every((creative) => creative.carouselSlideCount === 5)).toBe(true);
    expect(carouselRows.every((creative) => creative.organicMeta.formatRecommendation === "carousel")).toBe(true);
  });

  it("records the fixed OpenAI SMM Agent workflow metadata", () => {
    expect(buildSmmAgentWorkflowMeta()).toMatchObject({
      plannerProvider: "openai",
      plannerModel: expect.stringContaining("gpt"),
      promptProvider: "openai",
      imageProvider: "openai",
    });
  });
});
