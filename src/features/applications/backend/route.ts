import type { Hono } from "hono";
import { z } from "zod";
import { respond, failure } from "@/backend/http/response";
import {
  getLogger,
  getSupabase,
  type AppEnv,
} from "@/backend/hono/context";
import { requireAuthenticatedUser } from "@/backend/auth/utils";
import {
  ensureProfileRole,
  loadProfileById,
} from "@/features/profiles/backend/service";
import {
  CreateApplicationSchema,
  ApplicationStatusUpdateSchema,
} from "./schema";
import {
  applyToCampaign,
  listCampaignApplicants,
  listInfluencerApplications,
  updateApplicationStatus,
} from "./service";
import { applicationErrorCodes } from "./error";

const CampaignParamSchema = z.object({
  id: z.string().uuid("올바른 캠페인 ID가 아닙니다."),
});

const ApplicationParamSchema = z.object({
  id: z.string().uuid("올바른 신청 ID가 아닙니다."),
});

export const registerApplicationRoutes = (app: Hono<AppEnv>) => {
  app.get("/influencer/applications", async (c) => {
    const authResult = await requireAuthenticatedUser(c);

    if (!authResult.ok) {
      return respond(
        c,
        failure(
          401,
          applicationErrorCodes.unauthorized,
          authResult.reason === "MISSING_TOKEN"
            ? "인증 토큰이 필요합니다."
            : "인증에 실패했습니다."
        )
      );
    }

    const supabase = getSupabase(c);
    const profileResult = await loadProfileById(
      supabase,
      authResult.user.id
    );

    if (!profileResult.ok) {
      return respond(c, profileResult);
    }

    const roleResult = ensureProfileRole(profileResult.data, "influencer");

    if (!roleResult.ok) {
      return respond(
        c,
        failure(
          403,
          applicationErrorCodes.unauthorized,
          "인플루언서 계정만 지원 목록을 조회할 수 있습니다."
        )
      );
    }

    const result = await listInfluencerApplications(
      supabase,
      roleResult.data.id
    );

    return respond(c, result);
  });

  app.post("/campaigns/:id/applications", async (c) => {
    const authResult = await requireAuthenticatedUser(c);

    if (!authResult.ok) {
      return respond(
        c,
        failure(
          401,
          applicationErrorCodes.unauthorized,
          authResult.reason === "MISSING_TOKEN"
            ? "인증 토큰이 필요합니다."
            : "인증에 실패했습니다."
        )
      );
    }

    const paramResult = CampaignParamSchema.safeParse(c.req.param());

    if (!paramResult.success) {
      return respond(
        c,
        failure(
          400,
          applicationErrorCodes.invalidPayload,
          "잘못된 요청입니다.",
          paramResult.error.format()
        )
      );
    }

    let parsedBody: z.infer<typeof CreateApplicationSchema>;

    try {
      const body = await c.req.json();
      const validation = CreateApplicationSchema.safeParse(body);

      if (!validation.success) {
        return respond(
          c,
          failure(
            422,
            applicationErrorCodes.invalidPayload,
            "지원 정보가 올바르지 않습니다.",
            validation.error.format()
          )
        );
      }

      parsedBody = validation.data;
    } catch (error) {
      return respond(
        c,
        failure(
          400,
          applicationErrorCodes.invalidPayload,
          "요청 본문을 해석할 수 없습니다.",
          error instanceof Error ? error.message : undefined
        )
      );
    }

    const supabase = getSupabase(c);
    const profileResult = await loadProfileById(
      supabase,
      authResult.user.id
    );

    if (!profileResult.ok) {
      return respond(c, profileResult);
    }

    const roleResult = ensureProfileRole(profileResult.data, "influencer");

    if (!roleResult.ok) {
      return respond(
        c,
        failure(
          403,
          applicationErrorCodes.unauthorized,
          "인플루언서 계정만 체험단에 지원할 수 있습니다."
        )
      );
    }

    const result = await applyToCampaign(
      supabase,
      paramResult.data.id,
      roleResult.data.id,
      parsedBody
    );

    return respond(c, result);
  });

  app.get("/advertiser/campaigns/:id/applications", async (c) => {
    const authResult = await requireAuthenticatedUser(c);

    if (!authResult.ok) {
      return respond(
        c,
        failure(
          401,
          applicationErrorCodes.unauthorized,
          authResult.reason === "MISSING_TOKEN"
            ? "인증 토큰이 필요합니다."
            : "인증에 실패했습니다."
        )
      );
    }

    const paramResult = CampaignParamSchema.safeParse(c.req.param());

    if (!paramResult.success) {
      return respond(
        c,
        failure(
          400,
          applicationErrorCodes.invalidPayload,
          "잘못된 캠페인 ID입니다.",
          paramResult.error.format()
        )
      );
    }

    const supabase = getSupabase(c);
    const profileResult = await loadProfileById(
      supabase,
      authResult.user.id
    );

    if (!profileResult.ok) {
      return respond(c, profileResult);
    }

    const roleResult = ensureProfileRole(profileResult.data, "advertiser");

    if (!roleResult.ok) {
      return respond(
        c,
        failure(
          403,
          applicationErrorCodes.unauthorized,
          "광고주만 지원자를 조회할 수 있습니다."
        )
      );
    }

    const result = await listCampaignApplicants(
      supabase,
      paramResult.data.id,
      roleResult.data.id
    );

    return respond(c, result);
  });

  app.patch("/applications/:id/status", async (c) => {
    const authResult = await requireAuthenticatedUser(c);

    if (!authResult.ok) {
      return respond(
        c,
        failure(
          401,
          applicationErrorCodes.unauthorized,
          authResult.reason === "MISSING_TOKEN"
            ? "인증 토큰이 필요합니다."
            : "인증에 실패했습니다."
        )
      );
    }

    const paramResult = ApplicationParamSchema.safeParse(c.req.param());

    if (!paramResult.success) {
      return respond(
        c,
        failure(
          400,
          applicationErrorCodes.invalidPayload,
          "잘못된 신청 ID입니다.",
          paramResult.error.format()
        )
      );
    }

    let parsedBody: z.infer<typeof ApplicationStatusUpdateSchema>;

    try {
      const body = await c.req.json();
      const validation = ApplicationStatusUpdateSchema.safeParse(body);

      if (!validation.success) {
        return respond(
          c,
          failure(
            422,
            applicationErrorCodes.invalidPayload,
            "상태 변경 정보가 올바르지 않습니다.",
            validation.error.format()
          )
        );
      }

      parsedBody = validation.data;
    } catch (error) {
      return respond(
        c,
        failure(
          400,
          applicationErrorCodes.invalidPayload,
          "요청 본문을 해석할 수 없습니다.",
          error instanceof Error ? error.message : undefined
        )
      );
    }

    const supabase = getSupabase(c);
    const logger = getLogger(c);

    const profileResult = await loadProfileById(
      supabase,
      authResult.user.id
    );

    if (!profileResult.ok) {
      return respond(c, profileResult);
    }

    const roleResult = ensureProfileRole(profileResult.data, "advertiser");

    if (!roleResult.ok) {
      return respond(
        c,
        failure(
          403,
          applicationErrorCodes.unauthorized,
          "광고주만 선정 상태를 변경할 수 있습니다."
        )
      );
    }

    const result = await updateApplicationStatus(
      supabase,
      paramResult.data.id,
      roleResult.data.id,
      parsedBody
    );

    if (!result.ok && result.status >= 500) {
      logger.error("Failed to update application status", {
        error: result.error,
      });
    }

    return respond(c, result);
  });
};

