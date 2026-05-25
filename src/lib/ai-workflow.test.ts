import { describe, expect, it } from "vitest";
import {
  buildAdCopyPayload,
  buildGptImagePromptMessages,
  getGptModel,
  parseAiJson,
} from "./ai-workflow";

describe("GPT-only AI workflow helpers", () => {
  it("routes deep planning to gpt-4o and small edits to gpt-4o-mini", () => {
    expect(getGptModel("planning")).toContain("gpt-4o");
    expect(getGptModel("small-edit")).toContain("gpt-4o-mini");
  });

  it("parses AI JSON even when the response includes markdown fences", () => {
    expect(parseAiJson<{ headline: string }>("```json\n{\"headline\":\"Glow smarter\"}\n```")).toEqual({
      headline: "Glow smarter",
    });
  });

  it("parses AI JSON when surrounded by markdown code fences and preamble/postamble", () => {
    const input = "Here is the response:\n```json\n{\"headline\":\"Glow smarter\"}\n```\nHope that helps!";
    expect(parseAiJson<{ headline: string }>(input)).toEqual({
      headline: "Glow smarter",
    });
  });

  it("parses AI JSON when surrounded by plain text without code fences", () => {
    const input = "Response: {\"headline\":\"Glow smarter\"} - done.";
    expect(parseAiJson<{ headline: string }>(input)).toEqual({
      headline: "Glow smarter",
    });
  });

  it("builds an ad-copy payload from row copy fields", () => {
    const payload = buildAdCopyPayload({
      headline: "Hydrafacial Offer",
      subheadline: "Fresh skin with a calm premium feel",
      cta: "Book Now",
      caption: "Hydrafacial Offer at Glow Skin.",
      primaryText: "Promote only Hydrafacial.",
      hookAngle: "Trust/proof-led",
    });

    expect(payload).toEqual({
      headline: "Hydrafacial Offer",
      subheadline: "Fresh skin with a calm premium feel",
      cta: "Book Now",
      caption: "Hydrafacial Offer at Glow Skin.",
      primaryText: "Promote only Hydrafacial.",
      hookAngle: "Trust/proof-led",
    });
  });

  it("builds GPT image prompt messages from AI copy and brand kit", () => {
    const messages = buildGptImagePromptMessages({
      workflow: "campaign",
      sourceBrief: "Create one Hydrafacial offer creative.",
      aiCopy: {
        headline: "Hydrafacial Offer",
        subheadline: "Fresh skin with a calm premium feel",
        cta: "Book Now",
        caption: "Hydrafacial Offer at Glow Skin.",
        primaryText: "Promote only Hydrafacial.",
        hookAngle: "Trust/proof-led",
      },
      client: {
        name: "Glow Skin",
        industry: "Cosmetology Clinic",
        brandColors: ["Green", "Gold", "White"],
        fonts: ["Inter", "Playfair Display"],
        guidelinesText: "Premium, clean, compliant.",
        memoryInstructions: "Never use guaranteed-result claims.",
      },
      dimension: "4:5",
      platform: "Instagram",
      purpose: "Offer Creative",
      visualDirection: "Premium skincare composition",
    });

    const fullPrompt = messages.map((message) => message.content).join("\n");
    expect(fullPrompt).toContain("Generated copy");
    expect(fullPrompt).toContain("Hydrafacial Offer");
    expect(fullPrompt).toContain("Green, Gold, White");
    expect(fullPrompt).toContain("Return only JSON");
  });
});
