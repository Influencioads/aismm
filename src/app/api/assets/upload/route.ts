import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { saveUpload } from "@/lib/storage";

const metaSchema = z.object({
  clientId: z.string(),
  type: z.enum(["LOGO", "REFERENCE", "GENERATED"]).default("REFERENCE"),
});

export async function POST(request: Request) {
  await requireUser();
  const form = await request.formData();
  const file = form.get("file");
  const parsed = metaSchema.safeParse({
    clientId: form.get("clientId"),
    type: form.get("type") || "REFERENCE",
  });

  if (!(file instanceof File) || !parsed.success) {
    return NextResponse.json({ error: "Upload requires file, clientId, and type." }, { status: 400 });
  }

  const saved = await saveUpload(file, "uploads");
  const asset = await prisma.brandAsset.create({
    data: {
      clientId: parsed.data.clientId,
      type: parsed.data.type,
      fileName: saved.fileName,
      filePath: saved.filePath,
      mimeType: saved.mimeType,
      sizeBytes: saved.sizeBytes,
    },
  });

  if (parsed.data.type === "LOGO") {
    await prisma.client.update({ where: { id: parsed.data.clientId }, data: { logoUrl: saved.publicUrl } });
  }

  return NextResponse.json({ asset: { ...asset, url: saved.publicUrl } }, { status: 201 });
}
