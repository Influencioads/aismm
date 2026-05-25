import { NextResponse } from "next/server";
import { z } from "zod";
import { generateGoogleDisplayBatch } from "@/lib/google-display-generation";
import { requireUser } from "@/lib/session";

const googleDisplayGenerateSchema = z.object({
  clientId: z.string().min(1),
  brief: z.string().min(10),
  objective: z.string().min(2),
  audience: z.string().min(2),
  offer: z.string().optional(),
  landingPageUrl: z.string().url().optional().or(z.literal("")),
  tone: z.string().min(2),
  complianceNotes: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = googleDisplayGenerateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid Google Display generation request." }, { status: 400 });
    }

    const generated = await generateGoogleDisplayBatch({
      ...parsed.data,
      landingPageUrl: parsed.data.landingPageUrl || null,
      userId: user.id,
    });

    return NextResponse.json(generated);
  } catch (error) {
    console.error("Google Display generation failed", error);
    const message = error instanceof Error ? error.message : "Google Display generation failed.";
    const status = /not found/i.test(message) ? 404 : /missing|required|invalid/i.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
