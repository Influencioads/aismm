import fs from "node:fs/promises";
import path from "node:path";

const storageRoot = path.join(process.cwd(), "storage");

export async function ensureStorage() {
  await fs.mkdir(path.join(storageRoot, "uploads"), { recursive: true });
  await fs.mkdir(path.join(storageRoot, "generated"), { recursive: true });
}

export async function saveUpload(file: File, folder = "uploads") {
  await ensureStorage();
  const bytes = Buffer.from(await file.arrayBuffer());
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const fileName = `${Date.now()}-${safeName}`;
  const diskPath = path.join(storageRoot, folder, fileName);
  await fs.writeFile(diskPath, bytes);
  return {
    fileName,
    filePath: diskPath,
    publicUrl: `/api/download?path=${encodeURIComponent(diskPath)}`,
    sizeBytes: bytes.length,
    mimeType: file.type || "application/octet-stream",
  };
}

export async function saveBase64Image(base64: string, prefix = "creative") {
  await ensureStorage();
  const buffer = Buffer.from(base64, "base64");
  const fileName = `${prefix}-${Date.now()}.png`;
  const diskPath = path.join(storageRoot, "generated", fileName);
  await fs.writeFile(diskPath, buffer);
  return {
    fileName,
    filePath: diskPath,
    publicUrl: `/api/download?path=${encodeURIComponent(diskPath)}`,
    sizeBytes: buffer.length,
    mimeType: "image/png",
  };
}

export async function saveImageBuffer(buffer: Buffer, options: { prefix?: string; extension?: "png" | "jpg"; folder?: string } = {}) {
  await ensureStorage();
  const extension = options.extension || "png";
  const prefix = options.prefix || "creative";
  const folder = options.folder || "generated";
  const fileName = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const diskPath = path.join(storageRoot, folder, fileName);
  await fs.writeFile(diskPath, buffer);
  return {
    fileName,
    filePath: diskPath,
    publicUrl: `/api/download?path=${encodeURIComponent(diskPath)}`,
    sizeBytes: buffer.length,
    mimeType: extension === "jpg" ? "image/jpeg" : "image/png",
  };
}
