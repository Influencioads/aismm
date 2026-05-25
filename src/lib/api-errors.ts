type ApiErrorResponse = {
  status: number;
  error: string;
};

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) return String((error as any).message);
  return fallback;
}

function isDatabaseUnavailable(message: string) {
  return (
    message.includes("Can't reach database server") ||
    message.includes("ECONNREFUSED") ||
    message.toLowerCase().includes("connect")
  );
}

export function campaignPlanningErrorResponse(error: unknown): ApiErrorResponse {
  const message = errorMessage(error, "Campaign planning failed.");

  if (message === "Unauthorized") {
    return {
      status: 401,
      error: "Please sign in again before creating a campaign.",
    };
  }

  if (isDatabaseUnavailable(message)) {
    return {
      status: 500,
      error: "Database is not reachable. Start PostgreSQL, run Prisma migrations, then try creating the campaign again.",
    };
  }

  if (message.includes("OPENAI_API_KEY")) {
    return {
      status: 503,
      error: "AI campaign planning is not configured. Add OPENAI_API_KEY, then restart the server.",
    };
  }

  if (
    message.includes("AI planner") ||
    message.includes("OpenAI") ||
    message.includes("JSON") ||
    message.includes("validation")
  ) {
    return {
      status: 502,
      error: `AI campaign planning failed. ${message}`,
    };
  }

  return {
    status: 500,
    error: "Campaign planning failed. Check the server logs for details.",
  };
}
