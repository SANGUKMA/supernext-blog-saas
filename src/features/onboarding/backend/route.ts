import type { Hono } from "hono";
import { failure, respond } from "@/backend/http/response";
import {
  getLogger,
  getSupabase,
  type AppEnv,
} from "@/backend/hono/context";
import { OnboardingRequestSchema, type OnboardingRequest } from "./schema";
import { completeOnboarding } from "./service";
import { onboardingErrorCodes } from "./error";
import { requireAuthenticatedUser } from "@/backend/auth/utils";

export const registerOnboardingRoutes = (app: Hono<AppEnv>) => {
  app.post("/auth/onboarding", async (c) => {
    let parsedBody: OnboardingRequest;

    try {
      const body = await c.req.json();
      const result = OnboardingRequestSchema.safeParse(body);

      if (!result.success) {
        return respond(
          c,
          failure(
            422,
            onboardingErrorCodes.invalidPayload,
            "온보딩 정보가 올바르지 않습니다.",
            result.error.format()
          )
        );
      }

      parsedBody = result.data;
    } catch (error) {
      return respond(
        c,
        failure(
          400,
          onboardingErrorCodes.invalidPayload,
          "요청 본문을 해석할 수 없습니다.",
          error instanceof Error ? error.message : undefined
        )
      );
    }

    const authResult = await requireAuthenticatedUser(c);

    if (!authResult.ok) {
      const message =
        authResult.reason === "MISSING_TOKEN"
          ? "인증 토큰이 필요합니다."
          : "인증에 실패했습니다.";

      return respond(
        c,
        failure(
          401,
          onboardingErrorCodes.unauthorized,
          message
        )
      );
    }

    const supabase = getSupabase(c);
    const logger = getLogger(c);

    const onboardingResult = await completeOnboarding(
      supabase,
      authResult.user.id,
      parsedBody
    );

    if (!onboardingResult.ok && onboardingResult.status >= 500) {
      logger.error("Onboarding service returned error", onboardingResult.error);
    }

    return respond(c, onboardingResult);
  });
};

