import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { generateApprovedSmmRun } from "@/lib/smm-agent-generation";

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  try {
    const user = await requireUser();
    const run = await prisma.aiSmmAgentRun.findUnique({ where: { id: params.id } });
    if (!run) {
      return NextResponse.json({ error: "AI SMM agent run not found." }, { status: 404 });
    }
    if (!run.approvedAt) {
      return NextResponse.json({ error: "Approve the AI SMM agent run before retrying generation." }, { status: 400 });
    }

    await prisma.campaignCreative.updateMany({
      where: { campaign: { aiSmmRunClient: { runId: run.id } }, status: "failed" },
      data: { status: "planned", errorMessage: null, updatedAt: new Date() },
    });
    await prisma.aiSmmRunClient.updateMany({
      where: { runId: run.id, status: { in: ["failed", "partial"] } },
      data: { status: "planned", updatedAt: new Date() },
    });

    const result = await generateApprovedSmmRun(run.id, user.id);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI SMM retry failed.";
    const status = /unauthorized/i.test(message) ? 401 : /not found/i.test(message) ? 404 : /approved/i.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
