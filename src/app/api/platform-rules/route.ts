import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function GET() {
  await requireUser();
  const rules = await prisma.platformCreativeRule.findMany({
    where: { active: true },
    orderBy: [{ platform: "asc" }, { purpose: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json({ rules });
}
