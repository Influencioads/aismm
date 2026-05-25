import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";

export async function GET(request: Request) {
  await requireUser();
  const { searchParams } = new URL(request.url);
  const requestedPath = searchParams.get("path");
  if (!requestedPath) {
    return NextResponse.json({ error: "Missing file path." }, { status: 400 });
  }

  const resolved = path.resolve(requestedPath);
  const storageRoot = path.resolve(process.cwd(), "storage");
  if (!resolved.startsWith(storageRoot)) {
    return NextResponse.json({ error: "Invalid download path." }, { status: 400 });
  }

  const data = await fs.readFile(resolved);
  return new NextResponse(data, {
    headers: {
      "Content-Type": resolved.endsWith(".png") ? "image/png" : "application/octet-stream",
      "Content-Disposition": `attachment; filename="${path.basename(resolved)}"`,
    },
  });
}
