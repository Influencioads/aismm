import { describe, expect, it } from "vitest";
import { toCreativeToneEnum } from "./campaign-generation";

describe("campaign generation enum mapping", () => {
  it("maps free-text premium campaign tones to valid CreativeTone values", () => {
    expect(toCreativeToneEnum("Luxury modern high-converting")).toBe("LUXURY");
    expect(toCreativeToneEnum("Premium High CTR")).toBe("PREMIUM");
    expect(toCreativeToneEnum("High CTR")).toBe("HIGH_CTR");
  });
});
