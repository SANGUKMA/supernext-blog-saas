import type { Hono } from "hono";
import { z } from "zod";
import { respond, failure } from "@/backend/http/response";
import {
  getLogger,
  getSupabase,
  type AppEnv,
} from "@/backend/hono/context";
import {
  CampaignListQuerySchema,
  CreateCampaignSchema,
} from "./schema";
import {
  createCampaign,
  getCampaignById,
  listCampaigns,
} from "./service";
import { campaignErrorCodes } from "./error";
import {
  ensureProfileRole,
  loadProfileById,
} from "@/features/profiles/backend/service";
import { requireAuthenticatedUser } from "@/backend/auth/utils";

const CampaignIdParamSchema = z.object({
  id: z.string().uuid("올바른 캠페인 ID가 아닙니다."),
});

export const registerCampaignRoutes = (app: Hono<AppEnv>) => {
  app.get("/campaigns", async (c) => {
    const rawQuery = Object.fromEntries(
      new URL(c.req.url).searchParams.entries()
    );
    const parsedQuery = CampaignListQuerySchema.safeParse(rawQuery);

    if (!parsedQuery.success) {
      return respond(
        c,
        failure(
          400,
          campaignErrorCodes.listFailed,
          "잘못된 쿼리 파라미터입니다.",
          parsedQuery.error.format()
        )
      );
    }

    const supabase = getSupabase(c);
    const result = await listCampaigns(supabase, parsedQuery.data);

    return respond(c, result);
  });

  app.get("/campaigns/:id", async (c) => {
    const parsedParams = CampaignIdParamSchema.safeParse(c.req.param());

    if (!parsedParams.success) {
      return respond(
        c,
        failure(
          400,
          campaignErrorCodes.fetchFailed,
          "잘못된 캠페인 ID입니다.",
          parsedParams.error.format()
        )
      );
    }

    const supabase = getSupabase(c);
    const result = await getCampaignById(supabase, parsedParams.data.id);

    return respond(c, result);
  });

  app.post("/campaigns", async (c) => {
    let parsedBody: z.infer<typeof CreateCampaignSchema>;

    try {
      const body = await c.req.json();
      const result = CreateCampaignSchema.safeParse(body);

      if (!result.success) {
        return respond(
          c,
          failure(
            422,
            campaignErrorCodes.createFailed,
            "체험단 생성 정보가 올바르지 않습니다.",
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
          campaignErrorCodes.createFailed,
          "요청 본문을 해석할 수 없습니다.",
          error instanceof Error ? error.message : undefined
        )
      );
    }

    const authResult = await requireAuthenticatedUser(c);

    if (!authResult.ok) {
      return respond(
        c,
        failure(
          401,
          campaignErrorCodes.unauthorized,
          authResult.reason === "MISSING_TOKEN"
            ? "인증 토큰이 필요합니다."
            : "인증에 실패했습니다."
        )
      );
    }

    const supabase = getSupabase(c);
    const logger = getLogger(c);

    const profileResult = await loadProfileById(supabase, authResult.user.id);

    if (!profileResult.ok) {
      if (profileResult.status >= 500) {
        logger.error("Failed to load profile for campaign creation", {
          error: profileResult.error,
        });
      }

      return respond(c, profileResult);
    }

    const roleResult = ensureProfileRole(profileResult.data, "advertiser");

    if (!roleResult.ok) {
      return respond(
        c,
        failure(
          403,
          campaignErrorCodes.unauthorized,
          "체험단 등록은 광고주만 가능합니다."
        )
      );
    }

    const result = await createCampaign(
      supabase,
      roleResult.data.id,
      parsedBody
    );

    if (!result.ok && result.status >= 500) {
      logger.error("Failed to create campaign", { error: result.error });
    }

    return respond(c, result);
  });
};

