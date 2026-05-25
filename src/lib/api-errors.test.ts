import { describe, expect, it } from "vitest";
import { campaignPlanningErrorResponse } from "./api-errors";

describe("campaignPlanningErrorResponse", () => {
  it("returns an actionable database message for Prisma connection failures", () => {
    const response = campaignPlanningErrorResponse(new Error("Can't reach database server at `localhost:5432`"));

    expect(response).toEqual({
      status: 500,
      error: "Database is not reachable. Start PostgreSQL, run Prisma migrations, then try creating the campaign again.",
    });
  });

  it("returns a service unavailable message for AI planner failures", () => {
    const response = campaignPlanningErrorResponse(new Error("OPENAI_API_KEY is not configured."));

    expect(response).toEqual({
      status: 503,
      error: "AI campaign planning is not configured. Add OPENAI_API_KEY, then restart the server.",
    });
  });

  it("returns unauthorized when the session is missing", () => {
    const response = campaignPlanningErrorResponse(new Error("Unauthorized"));

    expect(response).toEqual({
      status: 401,
      error: "Please sign in again before creating a campaign.",
    });
  });
});
