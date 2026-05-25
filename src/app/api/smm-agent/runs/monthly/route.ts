import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { createMonthlySmmAgentRun, getNextSmmContentMonth } from "@/lib/smm-agent";

const monthlyRunSchema = z.object({
  contentMonth: z.string().regex(/^\d{4}-\d{2}$/).optional(),
});

async function authorizeSmmAgentRequest(request: Request) {
  const configuredSecret = process.env.SMM_AGENT_CRON_SECRET;
  const providedSecret = request.headers.get("x-smm-agent-secret") || new URL(request.url).searchParams.get("secret");
  if (configuredSecret && providedSecret === configuredSecret) {
    return null;
  }

  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}

export async function POST(request: Request) {
  try {
    const user = await authorizeSmmAgentRequest(request);
    const body = await request.json().catch(() => ({}));
    const parsed = monthlyRunSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid AI SMM monthly run request." }, { status: 400 });
    }

    const run = await createMonthlySmmAgentRun({
      contentMonth: parsed.data.contentMonth || getNextSmmContentMonth(new Date()),
      scheduledFor: new Date(),
      createdByUserId: user?.id,
    });

    return NextResponse.json({ run });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI SMM monthly run failed.";
    const status = /unauthorized/i.test(message) ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
