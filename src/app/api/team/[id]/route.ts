import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import {
  assertCanDeleteTeamUser,
  assertCanUpdateTeamUser,
  hashTeamPassword,
  normalizeTeamEmail,
  publicTeamUser,
  teamErrorResponse,
  teamUserSelect,
} from "@/lib/team";

const updateTeamUserSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().email(),
  password: z.string().min(8).optional().or(z.literal("")),
  role: z.enum(["ADMIN", "EMPLOYEE"]),
});

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  try {
    const currentUser = await requireAdmin();
    const parsed = updateTeamUserSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid team user data." }, { status: 400 });
    }

    const [targetUser, adminCount] = await Promise.all([
      prisma.user.findUnique({ where: { id: params.id }, select: teamUserSelect }),
      prisma.user.count({ where: { role: "ADMIN" } }),
    ]);
    if (!targetUser) {
      return NextResponse.json({ error: "Team user not found." }, { status: 404 });
    }

    assertCanUpdateTeamUser({
      currentUserId: currentUser.id,
      targetUser,
      nextRole: parsed.data.role,
      adminCount,
    });

    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        name: parsed.data.name,
        email: normalizeTeamEmail(parsed.data.email),
        role: parsed.data.role,
        ...(parsed.data.password ? { passwordHash: await hashTeamPassword(parsed.data.password) } : {}),
      },
      select: teamUserSelect,
    });

    return NextResponse.json({ user: publicTeamUser(user) });
  } catch (error) {
    const response = teamErrorResponse(error);
    return NextResponse.json({ error: response.error }, { status: response.status });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  try {
    const currentUser = await requireAdmin();
    const [targetUser, adminCount] = await Promise.all([
      prisma.user.findUnique({ where: { id: params.id }, select: teamUserSelect }),
      prisma.user.count({ where: { role: "ADMIN" } }),
    ]);
    if (!targetUser) {
      return NextResponse.json({ error: "Team user not found." }, { status: 404 });
    }

    assertCanDeleteTeamUser({ currentUserId: currentUser.id, targetUser, adminCount });

    await prisma.user.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const response = teamErrorResponse(error);
    return NextResponse.json({ error: response.error }, { status: response.status });
  }
}
