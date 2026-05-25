import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { saveUpload } from "@/lib/storage";

const clientWithLogoSchema = z.object({
  name: z.string().min(2),
  industry: z.string().min(2),
  brandColors: z.string().transform((value) => value.split(",").map((item) => item.trim()).filter(Boolean)),
  fonts: z.string().transform((value) => value.split(",").map((item) => item.trim()).filter(Boolean)),
  guidelinesText: z.string().min(1),
  memoryInstructions: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  await requireUser();
  const form = await request.formData();
  const logo = form.get("logoFile");
  const parsed = clientWithLogoSchema.safeParse({
    name: form.get("name"),
    industry: form.get("industry"),
    brandColors: form.get("brandColors"),
    fonts: form.get("fonts"),
    guidelinesText: form.get("guidelinesText"),
    memoryInstructions: form.get("memoryInstructions"),
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Name, industry, colors, fonts, and guidelines are required." }, { status: 400 });
  }

  if (!(logo instanceof File) || !logo.type.startsWith("image/")) {
    return NextResponse.json({ error: "Client logo image is required." }, { status: 400 });
  }

  const saved = await saveUpload(logo, "uploads");
  const client = await prisma.client.create({
    data: {
      ...parsed.data,
      logoUrl: saved.publicUrl,
      assets: {
        create: {
          type: "LOGO",
          fileName: saved.fileName,
          filePath: saved.filePath,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
        },
      },
    },
    include: { _count: { select: { assets: true, generations: true } } },
  });

  return NextResponse.json({ client }, { status: 201 });
}
