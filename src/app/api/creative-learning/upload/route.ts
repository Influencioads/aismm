import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { saveUpload } from "@/lib/storage";

export async function POST(request: Request) {
  await requireUser();
  const form = await request.formData();
  const file = form.get("file");
  const industry = String(form.get("industry") || "");
  const platform = String(form.get("platform") || "All");
  const purpose = String(form.get("purpose") || "General");
  const notes = String(form.get("notes") || "");
  if (!(file instanceof File) || !industry.trim()) {
    return NextResponse.json({ error: "Upload requires image file and industry." }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Creative learning upload must be an image." }, { status: 400 });
  }
  const saved = await saveUpload(file, "learning");
  const asset = await prisma.creativeLearningAsset.create({
    data: {
      fileName: saved.fileName,
      filePath: saved.filePath,
      mimeType: saved.mimeType,
      sizeBytes: saved.sizeBytes,
      industry,
      platform,
      purpose,
      notes: notes || null,
    },
  });
  return NextResponse.json({ asset: { ...asset, url: saved.publicUrl } }, { status: 201 });
}
