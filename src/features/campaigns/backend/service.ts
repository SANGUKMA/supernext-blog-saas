import type { SupabaseClient } from "@supabase/supabase-js";
import { campaignErrorCodes } from "./error";
import type {
  CampaignListQuery,
  CreateCampaignPayload,
} from "./schema";
import type { Database } from "@/lib/supabase/types";
import { failure, success, type HandlerResult } from "@/backend/http/response";

type CampaignRow = Database["public"]["Tables"]["campaigns"]["Row"];
type CampaignCategoryRow =
  Database["public"]["Tables"]["campaign_categories"]["Row"];
type CampaignMediaRow =
  Database["public"]["Tables"]["campaign_media"]["Row"];

export type CampaignSummary = {
  id: string;
  title: string;
  summary: string | null;
  mission: string;
  benefits: string;
  storeInfo: string | null;
  recruitmentStart: string;
  recruitmentEnd: string;
  capacity: number;
  status: Database["public"]["Enums"]["campaign_status"];
  createdAt: string;
  categories: string[];
  thumbnailUrl: string | null;
};

export type CampaignDetail = {
  id: string;
  title: string;
  summary: string | null;
  description: string | null;
  mission: string;
  benefits: string;
  storeInfo: string | null;
  recruitmentStart: string;
  recruitmentEnd: string;
  capacity: number;
  status: Database["public"]["Enums"]["campaign_status"];
  createdAt: string;
  updatedAt: string;
  categories: string[];
  media: Array<{
    url: string;
    mediaType: string;
    sortOrder: number;
  }>;
};

type CampaignListResult = HandlerResult<
  {
    items: CampaignSummary[];
    pagination: {
      page: number;
      pageSize: number;
      total: number | null;
    };
  },
  (typeof campaignErrorCodes)[keyof typeof campaignErrorCodes],
  unknown
>;

type CampaignDetailResult = HandlerResult<
  CampaignDetail,
  (typeof campaignErrorCodes)[keyof typeof campaignErrorCodes],
  unknown
>;

type CreateCampaignResult = HandlerResult<
  CampaignDetail,
  (typeof campaignErrorCodes)[keyof typeof campaignErrorCodes],
  unknown
>;

const mapSummary = (
  campaign: CampaignRow & {
    campaign_categories?: CampaignCategoryRow[] | null;
    campaign_media?: CampaignMediaRow[] | null;
  }
): CampaignSummary => {
  const sortedMedia =
    campaign.campaign_media?.sort(
      (a, b) => (a?.sort_order ?? 0) - (b?.sort_order ?? 0)
    ) ?? [];

  return {
    id: campaign.id,
    title: campaign.title,
    summary: campaign.summary ?? null,
    mission: campaign.mission,
    benefits: campaign.benefits,
    storeInfo: campaign.store_info ?? null,
    recruitmentStart: campaign.recruitment_start,
    recruitmentEnd: campaign.recruitment_end,
    capacity: campaign.capacity,
    status: campaign.status,
    createdAt: campaign.created_at,
    categories:
      campaign.campaign_categories?.map((item) => item.category) ?? [],
    thumbnailUrl: sortedMedia[0]?.url ?? null,
  };
};

const mapDetail = (
  campaign: CampaignRow & {
    campaign_categories?: CampaignCategoryRow[] | null;
    campaign_media?: CampaignMediaRow[] | null;
  }
): CampaignDetail => ({
  id: campaign.id,
  title: campaign.title,
  summary: campaign.summary ?? null,
  description: campaign.description ?? null,
  mission: campaign.mission,
  benefits: campaign.benefits,
  storeInfo: campaign.store_info ?? null,
  recruitmentStart: campaign.recruitment_start,
  recruitmentEnd: campaign.recruitment_end,
  capacity: campaign.capacity,
  status: campaign.status,
  createdAt: campaign.created_at,
  updatedAt: campaign.updated_at,
  categories:
    campaign.campaign_categories?.map((item) => item.category) ?? [],
  media:
    campaign.campaign_media
      ?.map((media) => ({
        url: media.url,
        mediaType: media.media_type,
        sortOrder: media.sort_order,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder) ?? [],
});

export const listCampaigns = async (
  supabase: SupabaseClient<Database>,
  query: CampaignListQuery
): Promise<CampaignListResult> => {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 12;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const statusFilter = query.status ?? "recruiting";

  let request = supabase
    .from("campaigns")
    .select(
      `
        *,
        campaign_categories ( category ),
        campaign_media ( url, media_type, sort_order )
      `,
      { count: "exact" }
    )
    .eq("status", statusFilter)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (query.keyword) {
    request = request.ilike("title", `%${query.keyword}%`);
  }

  if (query.category) {
    request = request.eq("campaign_categories.category", query.category);
  }

  const { data, error, count } = await request;

  if (error || !data) {
    return failure(
      500,
      campaignErrorCodes.listFailed,
      "체험단 목록을 불러오지 못했습니다.",
      error?.message
    );
  }

  return success({
    items: data.map(mapSummary),
    pagination: {
      page,
      pageSize,
      total: count ?? null,
    },
  });
};

export const getCampaignById = async (
  supabase: SupabaseClient<Database>,
  campaignId: string
): Promise<CampaignDetailResult> => {
  const { data, error } = await supabase
    .from("campaigns")
    .select(
      `
        *,
        campaign_categories ( category ),
        campaign_media ( url, media_type, sort_order )
      `
    )
    .eq("id", campaignId)
    .maybeSingle();

  if (error) {
    return failure(
      500,
      campaignErrorCodes.fetchFailed,
      "체험단 정보를 불러오는 중 오류가 발생했습니다.",
      error.message
    );
  }

  if (!data) {
    return failure(
      404,
      campaignErrorCodes.fetchFailed,
      "요청한 체험단을 찾을 수 없습니다."
    );
  }

  return success(mapDetail(data));
};

export const createCampaign = async (
  supabase: SupabaseClient<Database>,
  advertiserId: string,
  payload: CreateCampaignPayload
): Promise<CreateCampaignResult> => {
  if (payload.recruitmentEnd < payload.recruitmentStart) {
    return failure(
      400,
      campaignErrorCodes.invalidDateRange,
      "모집 종료일은 모집 시작일 이후여야 합니다."
    );
  }

  const { data, error } = await supabase
    .from("campaigns")
    .insert({
      advertiser_id: advertiserId,
      title: payload.title.trim(),
      summary: payload.summary?.trim() ?? null,
      description: payload.description?.trim() ?? null,
      mission: payload.mission.trim(),
      benefits: payload.benefits.trim(),
      store_info: payload.storeInfo?.trim() ?? null,
      recruitment_start: payload.recruitmentStart,
      recruitment_end: payload.recruitmentEnd,
      capacity: payload.capacity,
      status: "recruiting",
    })
    .select(
      `
        *,
        campaign_categories ( category ),
        campaign_media ( url, media_type, sort_order )
      `
    )
    .single();

  if (error || !data) {
    return failure(
      500,
      campaignErrorCodes.createFailed,
      "체험단을 생성하지 못했습니다.",
      error?.message
    );
  }

  const normalizedCategories = payload.categories
    ?.map((category) => category.trim())
    .filter((category) => category.length > 0);

  if (normalizedCategories && normalizedCategories.length > 0) {
    const { error: categoryError } = await supabase
      .from("campaign_categories")
      .insert(
        Array.from(new Set(normalizedCategories)).map((category) => ({
          campaign_id: data.id,
          category,
        }))
      );

    if (categoryError) {
      return failure(
        500,
        campaignErrorCodes.categorySyncFailed,
        "카테고리 정보를 저장하지 못했습니다.",
        categoryError.message
      );
    }
  }

  if (payload.media && payload.media.length > 0) {
    const { error: mediaError } = await supabase
      .from("campaign_media")
      .insert(
        payload.media.map((media) => ({
          campaign_id: data.id,
          url: media.url.trim(),
          media_type: media.mediaType,
          sort_order: media.sortOrder ?? 0,
        }))
      );

    if (mediaError) {
      return failure(
        500,
        campaignErrorCodes.mediaSyncFailed,
        "미디어 정보를 저장하지 못했습니다.",
        mediaError.message
      );
    }
  }

  const detail = await getCampaignById(supabase, data.id);

  if (!detail.ok) {
    return detail;
  }

  return detail;
};

