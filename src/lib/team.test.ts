import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import {
  assertCanDeleteTeamUser,
  assertCanUpdateTeamUser,
  hashTeamPassword,
  publicTeamUser,
  teamErrorResponse,
} from "./team";

const adminUser = {
  id: "admin-1",
  name: "Admin",
  email: "admin@example.com",
  role: "ADMIN" as const,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
  passwordHash: "secret-hash",
};

describe("team management helpers", () => {
  it("serializes team users without password hashes", () => {
    expect(publicTeamUser(adminUser)).toEqual({
      id: "admin-1",
      name: "Admin",
      email: "admin@example.com",
      role: "ADMIN",
      createdAt: adminUser.createdAt,
      updatedAt: adminUser.updatedAt,
    });
  });

  it("hashes team passwords with bcrypt", async () => {
    const hash = await hashTeamPassword("temporary-password");

    expect(hash).not.toBe("temporary-password");
    expect(await bcrypt.compare("temporary-password", hash)).toBe(true);
  });

  it("blocks current admin self-demotion", () => {
    expect(() => assertCanUpdateTeamUser({ currentUserId: "admin-1", targetUser: adminUser, nextRole: "EMPLOYEE", adminCount: 2 })).toThrow(
      "You cannot remove your own admin access.",
    );
  });

  it("blocks removing the last admin", () => {
    expect(() => assertCanUpdateTeamUser({ currentUserId: "other-admin", targetUser: adminUser, nextRole: "EMPLOYEE", adminCount: 1 })).toThrow(
      "At least one admin user is required.",
    );
  });

  it("blocks deleting yourself and deleting the last admin", () => {
    expect(() => assertCanDeleteTeamUser({ currentUserId: "admin-1", targetUser: adminUser, adminCount: 2 })).toThrow(
      "You cannot delete your own account.",
    );

    expect(() => assertCanDeleteTeamUser({ currentUserId: "other-admin", targetUser: adminUser, adminCount: 1 })).toThrow(
      "At least one admin user is required.",
    );
  });

  it("maps auth and validation errors to API status responses", () => {
    expect(teamErrorResponse(new Error("Unauthorized"))).toEqual({ status: 401, error: "Please sign in again." });
    expect(teamErrorResponse(new Error("Forbidden"))).toEqual({ status: 403, error: "Admin access is required." });
    expect(teamErrorResponse(new Error("Email already exists."))).toEqual({ status: 400, error: "Email already exists." });
  });
});
