import type { SupabaseClient } from "@supabase/supabase-js";
import { failure, success, type HandlerResult } from "@/backend/http/response";
import type { Database } from "@/lib/supabase/types";
import type {
  CreateApplicationPayload,
  ApplicationStatusUpdatePayload,
} from "./schema";
import { applicationErrorCodes } from "./error";

type ApplicationRow =
  Database["public"]["Tables"]["campaign_applications"]["Row"];

type InfluencerApplicationListItem = {
  applicationId: string;
  status: Database["public"]["Enums"]["application_status"];
  motivation: string | null;
  plannedVisitDate: string | null;
  submittedAt: string;
  campaign: {
    id: string;
    title: string;
    mission: string;
    benefits: string;
    status: Database["public"]["Enums"]["campaign_status"];
    recruitmentStart: string;
    recruitmentEnd: string;
  };
};

type CampaignApplicant = {
  applicationId: string;
  influencerId: string;
  motivation: string | null;
  plannedVisitDate: string | null;
  status: Database["public"]["Enums"]["application_status"];
  submittedAt: string;
  influencer: {
    name: string;
    phone: string;
  };
};

type ApplicationHandlerResult = HandlerResult<
  ApplicationRow,
  (typeof applicationErrorCodes)[keyof typeof applicationErrorCodes],
  unknown
>;

type InfluencerApplicationListResult = HandlerResult<
  InfluencerApplicationListItem[],
  (typeof applicationErrorCodes)[keyof typeof applicationErrorCodes],
  unknown
>;

type CampaignApplicantListResult = HandlerResult<
  CampaignApplicant[],
  (typeof applicationErrorCodes)[keyof typeof applicationErrorCodes],
  unknown
>;

const trimPayload = (payload: CreateApplicationPayload) => ({
  motivation: payload.motivation.trim(),
  plannedVisitDate: payload.plannedVisitDate?.trim(),
});

export const applyToCampaign = async (
  supabase: SupabaseClient<Database>,
  campaignId: string,
  influencerId: string,
  payload: CreateApplicationPayload
): Promise<ApplicationHandlerResult> => {
  const campaign = await supabase
    .from("campaigns")
    .select("id, status")
    .eq("id", campaignId)
    .maybeSingle();

  if (campaign.error) {
    return failure(
      500,
      applicationErrorCodes.campaignNotFound,
      "체험단 정보를 확인할 수 없습니다.",
      campaign.error.message
    );
  }

  if (!campaign.data) {
    return failure(
      404,
      applicationErrorCodes.campaignNotFound,
      "존재하지 않는 체험단입니다."
    );
  }

  if (campaign.data.status !== "recruiting") {
    return failure(
      409,
      applicationErrorCodes.campaignClosed,
      "모집 중인 체험단이 아닙니다."
    );
  }

  const trimmed = trimPayload(payload);

  const { data, error } = await supabase
    .from("campaign_applications")
    .insert({
      campaign_id: campaignId,
      influencer_id: influencerId,
      motivation: trimmed.motivation,
      planned_visit_date: trimmed.plannedVisitDate ?? null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return failure(
        409,
        applicationErrorCodes.alreadyApplied,
        "이미 지원한 체험단입니다."
      );
    }

    return failure(
      500,
      applicationErrorCodes.createFailed,
      "체험단 지원에 실패했습니다.",
      error.message
    );
  }

  return success(data, 201);
};

export const listInfluencerApplications = async (
  supabase: SupabaseClient<Database>,
  influencerId: string
): Promise<InfluencerApplicationListResult> => {
  const { data, error } = await supabase
    .from("campaign_applications")
    .select(
      `
        id,
        campaign_id,
        status,
        motivation,
        planned_visit_date,
        submitted_at,
        campaign:campaigns (
          id,
          title,
          mission,
          benefits,
          status,
          recruitment_start,
          recruitment_end
        )
      `
    )
    .eq("influencer_id", influencerId)
    .order("submitted_at", { ascending: false });

  if (error || !data) {
    return failure(
      500,
      applicationErrorCodes.listFailed,
      "지원 목록을 불러오지 못했습니다.",
      error?.message
    );
  }

  const items = data
    .filter((record) => record.campaign !== null)
    .map((record) => ({
      applicationId: record.id,
      status: record.status,
      motivation: record.motivation,
      plannedVisitDate: record.planned_visit_date,
      submittedAt: record.submitted_at,
      campaign: {
        id: record.campaign!.id,
        title: record.campaign!.title,
        mission: record.campaign!.mission,
        benefits: record.campaign!.benefits,
        status: record.campaign!.status,
        recruitmentStart: record.campaign!.recruitment_start,
        recruitmentEnd: record.campaign!.recruitment_end,
      },
    }));

  return success(items);
};

export const listCampaignApplicants = async (
  supabase: SupabaseClient<Database>,
  campaignId: string,
  advertiserId: string
): Promise<CampaignApplicantListResult> => {
  const campaignResult = await supabase
    .from("campaigns")
    .select("id, advertiser_id")
    .eq("id", campaignId)
    .maybeSingle();

  if (campaignResult.error) {
    return failure(
      500,
      applicationErrorCodes.listFailed,
      "캠페인 정보를 확인할 수 없습니다.",
      campaignResult.error.message
    );
  }

  if (!campaignResult.data) {
    return failure(
      404,
      applicationErrorCodes.campaignNotFound,
      "체험단을 찾을 수 없습니다."
    );
  }

  if (campaignResult.data.advertiser_id !== advertiserId) {
    return failure(
      403,
      applicationErrorCodes.unauthorized,
      "해당 체험단에 대한 접근 권한이 없습니다."
    );
  }

  const { data, error } = await supabase
    .from("campaign_applications")
    .select(
      `
        id,
        influencer_id,
        status,
        motivation,
        planned_visit_date,
        submitted_at,
        influencer:profiles (
          name,
          phone
        )
      `
    )
    .eq("campaign_id", campaignId)
    .order("submitted_at", { ascending: true });

  if (error || !data) {
    return failure(
      500,
      applicationErrorCodes.listFailed,
      "지원자 목록을 불러오지 못했습니다.",
      error?.message
    );
  }

  const items = data
    .filter((record) => record.influencer !== null)
    .map((record) => ({
      applicationId: record.id,
      influencerId: record.influencer_id,
      motivation: record.motivation,
      plannedVisitDate: record.planned_visit_date,
      status: record.status,
      submittedAt: record.submitted_at,
      influencer: {
        name: record.influencer!.name,
        phone: record.influencer!.phone,
      },
    }));

  return success(items);
};

export const updateApplicationStatus = async (
  supabase: SupabaseClient<Database>,
  applicationId: string,
  advertiserId: string,
  payload: ApplicationStatusUpdatePayload
): Promise<ApplicationHandlerResult> => {
  const { data: application, error: fetchError } = await supabase
    .from("campaign_applications")
    .select(
      `
        *,
        campaign:campaigns ( id, advertiser_id )
      `
    )
    .eq("id", applicationId)
    .maybeSingle();

  if (fetchError) {
    return failure(
      500,
      applicationErrorCodes.updateFailed,
      "신청 정보를 불러오지 못했습니다.",
      fetchError.message
    );
  }

  if (!application || !application.campaign) {
    return failure(
      404,
      applicationErrorCodes.campaignNotFound,
      "신청 정보를 찾을 수 없습니다."
    );
  }

  if (application.campaign.advertiser_id !== advertiserId) {
    return failure(
      403,
      applicationErrorCodes.unauthorized,
      "해당 신청에 대한 권한이 없습니다."
    );
  }

  if (application.status === payload.status) {
    return failure(
      409,
      applicationErrorCodes.updateNotAllowed,
      "이미 동일한 상태입니다."
    );
  }

  const { data, error: updateError } = await supabase
    .from("campaign_applications")
    .update({
      status: payload.status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", applicationId)
    .select()
    .single();

  if (updateError || !data) {
    return failure(
      500,
      applicationErrorCodes.updateFailed,
      "신청 상태를 변경하지 못했습니다.",
      updateError?.message
    );
  }

  const { error: logError } = await supabase
    .from("campaign_selection_logs")
    .insert({
      application_id: applicationId,
      previous_status: application.status,
      new_status: payload.status,
      changed_by: advertiserId,
      note: payload.note ?? null,
    });

  if (logError) {
    return failure(
      500,
      applicationErrorCodes.logFailed,
      "선정 기록을 남기지 못했습니다.",
      logError.message
    );
  }

  return success(data);
};

