import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

function loadLocalEnv() {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) return;

  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadLocalEnv();

const prisma = new PrismaClient();

async function main() {
  const adminEmail = "admin@influencioads.com";
  const legacyAdminEmail = "admin@agency.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminPassword) {
    throw new Error("SEED_ADMIN_PASSWORD is required to seed or update the default admin user.");
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  const legacyAdmin = await prisma.user.findUnique({ where: { email: legacyAdminEmail } });

  if (existingAdmin) {
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: { name: "Agency Admin", passwordHash, role: "ADMIN" },
    });
  } else if (legacyAdmin) {
    await prisma.user.update({
      where: { id: legacyAdmin.id },
      data: {
        name: "Agency Admin",
        email: adminEmail,
        passwordHash,
        role: "ADMIN",
      },
    });
  } else {
    await prisma.user.create({
      data: {
        name: "Agency Admin",
        email: adminEmail,
        passwordHash,
        role: "ADMIN",
      },
    });
  }

  const clients = [
    {
      name: "Regis Estates",
      industry: "Real Estate",
      brandColors: ["#07070B", "#FF2DAA", "#F8F7FB"],
      fonts: ["Playfair Display", "Inter"],
      guidelinesText:
        "Luxury editorial layouts, generous whitespace, logo top-left, vivid pink CTA accents, no clutter.",
    },
    {
      name: "Stellar Health",
      industry: "Healthcare",
      brandColors: ["#07070B", "#FF2DAA", "#FFFFFF"],
      fonts: ["Inter", "Source Sans 3"],
      guidelinesText:
        "Clean, reassuring healthcare visuals with readable copy, ethical claims, and calm color balance.",
    },
    {
      name: "Urban Lifestyle",
      industry: "E-commerce",
      brandColors: ["#191B23", "#FF2DAA", "#FFFFFF"],
      fonts: ["Inter", "Montserrat"],
      guidelinesText:
        "Modern retail energy, high contrast product focus, direct offer hierarchy, strong CTA placement.",
    },
  ];

  for (const client of clients) {
    await prisma.client.upsert({
      where: { name: client.name },
      update: client,
      create: client,
    });
  }
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
