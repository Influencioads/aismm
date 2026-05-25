import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { hashTeamPassword, normalizeTeamEmail, publicTeamUser, teamErrorResponse, teamUserSelect } from "@/lib/team";

const createTeamUserSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["ADMIN", "EMPLOYEE"]),
});

export async function GET() {
  try {
    await requireAdmin();
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: teamUserSelect,
    });
    return NextResponse.json({ users });
  } catch (error) {
    const response = teamErrorResponse(error);
    return NextResponse.json({ error: response.error }, { status: response.status });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const parsed = createTeamUserSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid team user data." }, { status: 400 });
    }

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: normalizeTeamEmail(parsed.data.email),
        passwordHash: await hashTeamPassword(parsed.data.password),
        role: parsed.data.role,
      },
      select: teamUserSelect,
    });

    return NextResponse.json({ user: publicTeamUser(user) }, { status: 201 });
  } catch (error) {
    const response = teamErrorResponse(error);
    return NextResponse.json({ error: response.error }, { status: response.status });
  }
}
