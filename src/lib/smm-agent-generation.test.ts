import { describe, expect, it } from "vitest";
import { assertSmmRunApproved } from "./smm-agent-generation";

describe("AI SMM agent generation approval gate", () => {
  it("blocks ChatGPT prompt writing and GPT image generation before approval", () => {
    expect(() => assertSmmRunApproved({ approvedAt: null, status: "planned" })).toThrow(
      "AI SMM agent run must be approved before prompt writing or image generation can start.",
    );
  });

  it("allows generation after master approval", () => {
    expect(() => assertSmmRunApproved({ approvedAt: new Date("2026-06-05T03:30:00.000Z"), status: "approved" })).not.toThrow();
  });
});
