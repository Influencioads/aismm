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
    if (!["planned", "partial", "approved"].includes(run.status)) {
      return NextResponse.json({ error: `AI SMM agent run cannot be approved from status ${run.status}.` }, { status: 400 });
    }

    await prisma.aiSmmAgentRun.update({
      where: { id: run.id },
      data: {
        status: "approved",
        approvedAt: run.approvedAt || new Date(),
        approvedByUserId: run.approvedByUserId || user.id,
      },
    });

    const result = await generateApprovedSmmRun(run.id, user.id);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI SMM approval and generation failed.";
    const status = /unauthorized/i.test(message) ? 401 : /not found/i.test(message) ? 404 : /approved|status/i.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
