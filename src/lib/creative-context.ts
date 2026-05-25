import { prisma } from "./prisma";

export type IdeationPromptRule = {
  category: string;
  instruction: string;
  required: boolean;
  appliesTo: string;
};

export type LearningPromptInsight = {
  source: string;
  visualRules: string[];
  promptRules: string[];
  mistakes: string[];
};

export async function getClientIdeationRules(clientId: string, mode: "AD" | "ORGANIC" | "BOTH" = "AD") {
  const rules = await prisma.clientIdeationRule.findMany({
    where: {
      clientId,
      active: true,
      appliesTo: mode === "BOTH" ? undefined : { in: [mode, "BOTH"] },
    },
    orderBy: [{ required: "desc" }, { category: "asc" }, { createdAt: "asc" }],
  });
  return rules.map((rule) => ({
    category: rule.category,
    instruction: rule.instruction,
    required: rule.required,
    appliesTo: rule.appliesTo,
  }));
}

export async function getRelevantLearningInsights(input: { industry: string; platform?: string | null; purpose?: string | null }) {
  const assets = await prisma.creativeLearningAsset.findMany({
    where: {
      status: "analyzed",
      industry: { contains: input.industry, mode: "insensitive" },
      platform: input.platform ? { in: [input.platform, "All"] } : undefined,
      purpose: input.purpose ? { in: [input.purpose, "General"] } : undefined,
    },
    include: { insights: { orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: { updatedAt: "desc" },
    take: 3,
  });
  return assets
    .flatMap((asset) =>
      asset.insights.map((insight) => ({
        source: `${asset.industry} / ${asset.platform} / ${asset.purpose}`,
        visualRules: insight.visualRules,
        promptRules: insight.promptRules,
        mistakes: insight.mistakes,
      })),
    )
    .slice(0, 3);
}

export async function getPlatformRules(platform?: string | null, purpose?: string | null) {
  const rules = await prisma.platformCreativeRule.findMany({
    where: {
      active: true,
      platform: platform ? { in: [platform, "All"] } : undefined,
      purpose: purpose ? { in: [purpose, "General"] } : undefined,
    },
    orderBy: { createdAt: "asc" },
    take: 12,
  });
  return rules.map((rule) => rule.rule);
}
