import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, setSessionCookie } from "@/lib/session";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid login payload." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await setSessionCookie(createSessionToken(user.id));
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Login failed.";
    const databaseUnavailable =
      message.includes("Can't reach database server") ||
      message.includes("ECONNREFUSED") ||
      message.includes("connect");

    return NextResponse.json(
      {
        error: databaseUnavailable
          ? "Database is not reachable. Start PostgreSQL, run Prisma migrations, then try logging in again."
          : "Login failed. Check the server logs for details.",
      },
      { status: 500 },
    );
  }
}
