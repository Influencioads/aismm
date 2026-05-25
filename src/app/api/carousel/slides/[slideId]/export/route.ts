import fs from "node:fs";
import fsp from "node:fs/promises";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    if ((currentLine + " " + word).trim().length <= maxCharsPerLine) {
      currentLine = (currentLine + " " + word).trim();
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

export async function GET(request: Request, context: { params: Promise<{ slideId: string }> }) {
  const params = await context.params;
  try {
    await requireUser();

    const slide = await prisma.carouselSlide.findUnique({
      where: { id: params.slideId },
      include: {
        batch: {
          include: {
            client: true,
          },
        },
      },
    });

    if (!slide) {
      return NextResponse.json({ error: "Slide not found." }, { status: 404 });
    }

    if (slide.status !== "completed" || !slide.imagePath || !fs.existsSync(slide.imagePath)) {
      return NextResponse.json({ error: "Slide background image is not generated yet." }, { status: 400 });
    }

    const bgBuffer = await fsp.readFile(slide.imagePath);
    const metadata = await sharp(bgBuffer).metadata();
    const width = metadata.width || 1024;
    const height = metadata.height || 1024;

    // Retrieve and encode the client's logo asset to base64 for embedding in the SVG
    let logoBase64 = "";
    const logoAsset = await prisma.brandAsset.findFirst({
      where: { clientId: slide.batch.client.id, type: "LOGO", mimeType: { startsWith: "image/" } },
      orderBy: { createdAt: "desc" },
    });

    if (logoAsset && fs.existsSync(logoAsset.filePath)) {
      const logoBuffer = await fsp.readFile(logoAsset.filePath);
      const logoMime = logoAsset.mimeType || "image/png";
      logoBase64 = `data:${logoMime};base64,${logoBuffer.toString("base64")}`;
    }

    const primaryColor = slide.batch.client.brandColors[0] || "#3b82f6";
    const titleLines = wrapText(slide.slideTitle, 28);
    const copyLines = wrapText(slide.mainCopy, 46);

    let titleSvg = "";
    let y = height * 0.3; // Start height for title block
    for (const line of titleLines) {
      titleSvg += `<text x="85" y="${y}" fill="#ffffff" font-family="sans-serif" font-size="44" font-weight="900" text-anchor="start">${escapeHtml(line)}</text>`;
      y += 55;
    }

    y += 25; // Margin between title and description

    let copySvg = "";
    for (const line of copyLines) {
      copySvg += `<text x="85" y="${y}" fill="#f3f4f6" font-family="sans-serif" font-size="25" font-weight="normal" text-anchor="start">${escapeHtml(line)}</text>`;
      y += 36;
    }

    const svg = `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style="stop-color:black;stop-opacity:0.35" />
            <stop offset="100%" style="stop-color:black;stop-opacity:0.85" />
          </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#grad)"/>
        <rect width="${width}" height="${height}" fill="black" fill-opacity="0.3"/>
        ${logoBase64 ? `<image href="${logoBase64}" x="${width - 190}" y="45" width="130" height="45" preserveAspectRatio="xMidYMid meet"/>` : ""}
        <text x="85" y="75" fill="#ffffff" font-family="sans-serif" font-size="20" font-weight="800" letter-spacing="1.5" opacity="0.8">${escapeHtml(slide.batch.client.name.toUpperCase())}</text>
        <rect x="55" y="${height * 0.3 - 35}" width="6" height="${titleLines.length * 55}" fill="${primaryColor}" rx="3"/>
        ${titleSvg}
        ${copySvg}
        <text x="${width / 2}" y="${height - 50}" fill="#ffffff" font-family="sans-serif" font-size="18" font-weight="700" text-anchor="middle" opacity="0.75">Slide ${slide.sortOrder} of ${slide.batch.slideCount}</text>
      </svg>
    `;

    const composedBuffer = await sharp(bgBuffer)
      .composite([{ input: Buffer.from(svg) }])
      .png()
      .toBuffer();

    return new NextResponse(composedBuffer as any, {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="${slide.batch.client.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-slide-${slide.sortOrder}.png"`,
      },
    });
  } catch (error) {
    console.error("Export slide failed", error);
    return NextResponse.json({ error: "Failed to export composed slide." }, { status: 500 });
  }
}
