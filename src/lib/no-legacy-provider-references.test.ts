import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const rootDir = process.cwd();

const scannedFiles = [
  "README.md",
  ".env.example",
  "docker-compose.yml",
  "prisma/schema.prisma",
  "prisma/migrations/20260524225000_add_hybrid_ai_workflow_fields/migration.sql",
  "src/lib/ai-workflow.ts",
  "src/lib/ai-workflow.test.ts",
];

describe("GPT-only provider references", () => {
  it("does not include legacy provider references in shipped source, config, or docs", () => {
    const forbiddenWords = [
      ["anth", "ropic"].join(""),
      ["clau", "de"].join(""),
      ["son", "net"].join(""),
      ["hai", "ku"].join(""),
    ];
    const forbiddenPattern = new RegExp(forbiddenWords.join("|"), "i");

    const offenders = scannedFiles.filter((file) => {
      const content = readFileSync(join(rootDir, file), "utf8");
      return forbiddenPattern.test(content);
    });

    expect(offenders).toEqual([]);
  });
});
