import bcrypt from "bcryptjs";
import type { UserRole } from "@prisma/client";

export type PublicTeamUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
};

type TeamUserWithHash = PublicTeamUser & { passwordHash: string };

type TeamErrorStatus = 400 | 401 | 403 | 404 | 409 | 500;

export class TeamError extends Error {
  status: TeamErrorStatus;

  constructor(message: string, status: TeamErrorStatus = 400) {
    super(message);
    this.name = "TeamError";
    this.status = status;
  }
}

export const teamUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} as const;

export function publicTeamUser(user: PublicTeamUser | TeamUserWithHash): PublicTeamUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function normalizeTeamEmail(email: string) {
  return email.trim().toLowerCase();
}

export function hashTeamPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function assertCanUpdateTeamUser(params: {
  currentUserId: string;
  targetUser: PublicTeamUser;
  nextRole: UserRole;
  adminCount: number;
}) {
  const { currentUserId, targetUser, nextRole, adminCount } = params;
  if (targetUser.id === currentUserId && targetUser.role === "ADMIN" && nextRole !== "ADMIN") {
    throw new TeamError("You cannot remove your own admin access.", 400);
  }
  if (targetUser.role === "ADMIN" && nextRole !== "ADMIN" && adminCount <= 1) {
    throw new TeamError("At least one admin user is required.", 400);
  }
}

export function assertCanDeleteTeamUser(params: {
  currentUserId: string;
  targetUser: PublicTeamUser;
  adminCount: number;
}) {
  const { currentUserId, targetUser, adminCount } = params;
  if (targetUser.id === currentUserId) {
    throw new TeamError("You cannot delete your own account.", 400);
  }
  if (targetUser.role === "ADMIN" && adminCount <= 1) {
    throw new TeamError("At least one admin user is required.", 400);
  }
}

export function teamErrorResponse(error: unknown): { status: TeamErrorStatus; error: string } {
  if (error instanceof TeamError) {
    return { status: error.status, error: error.message };
  }
  const message = error instanceof Error ? error.message : "Team management failed.";
  if (message === "Unauthorized") {
    return { status: 401, error: "Please sign in again." };
  }
  if (message === "Forbidden") {
    return { status: 403, error: "Admin access is required." };
  }
  if (/unique|duplicate|already exists/i.test(message)) {
    return { status: 400, error: "Email already exists." };
  }
  return { status: 500, error: "Team management failed. Check the server logs for details." };
}
