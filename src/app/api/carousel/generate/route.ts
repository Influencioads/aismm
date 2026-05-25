import { NextResponse } from "next/server";
import { z } from "zod";
import { generateCarouselBatch } from "@/lib/carousel-generation";
import { requireUser } from "@/lib/session";

const carouselGenerateSchema = z.object({
  clientId: z.string().min(1),
  platform: z.string().min(1),
  slideCount: z.number().int().min(3).max(10),
  topic: z.string().min(3),
  contentType: z.string().min(1),
  toneStyle: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = carouselGenerateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid carousel generation request." }, { status: 400 });
    }

    const generated = await generateCarouselBatch({
      ...parsed.data,
      userId: user.id,
    });

    return NextResponse.json(generated);
  } catch (error) {
    console.error("Carousel generation failed", error);
    const message = error instanceof Error ? error.message : "Carousel generation failed.";
    const status = /not found/i.test(message) ? 404 : /missing|required|invalid|colors|fonts/i.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
