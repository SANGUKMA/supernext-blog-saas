import type { SupabaseClient } from "@supabase/supabase-js";
import { onboardingErrorCodes } from "./error";
import type {
  OnboardingRequest,
} from "./schema";
import type { Database } from "@/lib/supabase/types";
import { failure, success, type HandlerResult } from "@/backend/http/response";

type OnboardingProfile =
  Database["public"]["Tables"]["profiles"]["Row"];

type OnboardingSuccess = {
  profile: OnboardingProfile;
};

type OnboardingServiceResult = HandlerResult<
  OnboardingSuccess,
  (typeof onboardingErrorCodes)[keyof typeof onboardingErrorCodes],
  unknown
>;

const toDateOrNull = (value: string | undefined) => {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.valueOf())) {
    return null;
  }

  return date.toISOString().slice(0, 10);
};

export const completeOnboarding = async (
  supabase: SupabaseClient<Database>,
  userId: string,
  payload: OnboardingRequest
): Promise<OnboardingServiceResult> => {
  const { data: existingProfile, error: fetchError } = await supabase
    .from("profiles")
    .select("id, role, onboarding_completed")
    .eq("id", userId)
    .maybeSingle();

  if (fetchError) {
    return failure(
      500,
      onboardingErrorCodes.fetchProfileFailed,
      "프로필 정보를 불러오지 못했습니다.",
      fetchError.message
    );
  }

  if (existingProfile?.onboarding_completed) {
    return failure(
      409,
      onboardingErrorCodes.alreadyCompleted,
      "이미 온보딩을 완료한 계정입니다."
    );
  }

  if (existingProfile && existingProfile.role !== payload.role) {
    return failure(
      409,
      onboardingErrorCodes.roleMismatch,
      "선택한 역할이 기존 정보와 일치하지 않습니다."
    );
  }

  const now = new Date().toISOString();

  const { data: profileRow, error: upsertProfileError } = await supabase
    .from("profiles")
    .upsert(
      {
        id: userId,
        role: payload.role,
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        onboarding_completed: true,
        updated_at: now,
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (upsertProfileError || !profileRow) {
    return failure(
      500,
      onboardingErrorCodes.upsertProfileFailed,
      "프로필 저장 중 문제가 발생했습니다.",
      upsertProfileError?.message
    );
  }

  if (payload.role === "advertiser") {
    const advertiserPayload = payload.advertiser;
    const homepageUrl = advertiserPayload.homepageUrl
      ? advertiserPayload.homepageUrl.trim()
      : undefined;

    const { error: upsertAdvertiserError } = await supabase
      .from("advertiser_profiles")
      .upsert(
        {
          profile_id: userId,
          company_name: advertiserPayload.companyName.trim(),
          business_number: advertiserPayload.businessNumber.trim(),
          location: advertiserPayload.location.trim(),
          category: advertiserPayload.category.trim(),
          homepage_url: homepageUrl && homepageUrl.length > 0 ? homepageUrl : null,
          updated_at: now,
        },
        { onConflict: "profile_id" }
      );

    if (upsertAdvertiserError) {
      return failure(
        500,
        onboardingErrorCodes.upsertAdvertiserFailed,
        "광고주 상세 정보를 저장하지 못했습니다.",
        upsertAdvertiserError.message
      );
    }
  }

  if (payload.role === "influencer") {
    const influencerPayload = payload.influencer;

    const { error: upsertInfluencerError } = await supabase
      .from("influencer_profiles")
      .upsert(
        {
          profile_id: userId,
          birthdate: toDateOrNull(influencerPayload.birthdate),
          primary_channel: influencerPayload.primaryChannel ?? null,
          bio:
            influencerPayload.bio && influencerPayload.bio.trim().length > 0
              ? influencerPayload.bio.trim()
              : null,
          updated_at: now,
        },
        { onConflict: "profile_id" }
      );

    if (upsertInfluencerError) {
      return failure(
        500,
        onboardingErrorCodes.upsertInfluencerFailed,
        "인플루언서 상세 정보를 저장하지 못했습니다.",
        upsertInfluencerError.message
      );
    }

    if (payload.channels) {
      const { error: removeChannelsError } = await supabase
        .from("influencer_channels")
        .delete()
        .eq("profile_id", userId);

      if (removeChannelsError) {
        return failure(
          500,
          onboardingErrorCodes.syncChannelsFailed,
          "SNS 채널 정보를 초기화하지 못했습니다.",
          removeChannelsError.message
        );
      }

      if (payload.channels.length > 0) {
        const insertData = payload.channels.map((channel) => ({
          profile_id: userId,
          platform: channel.platform,
          handle: channel.handle.trim(),
          url: channel.url.trim(),
        }));

        const { error: insertChannelsError } = await supabase
          .from("influencer_channels")
          .insert(insertData);

        if (insertChannelsError) {
          return failure(
            500,
            onboardingErrorCodes.syncChannelsFailed,
            "SNS 채널 정보를 저장하지 못했습니다.",
            insertChannelsError.message
          );
        }
      }
    }
  }

  return success<OnboardingSuccess>({ profile: profileRow }, 200);
};

