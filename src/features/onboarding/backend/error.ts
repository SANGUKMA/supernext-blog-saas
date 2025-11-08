export const onboardingErrorCodes = {
  unauthorized: "UNAUTHORIZED",
  invalidPayload: "INVALID_ONBOARDING_PAYLOAD",
  fetchProfileFailed: "FETCH_PROFILE_FAILED",
  alreadyCompleted: "ONBOARDING_ALREADY_COMPLETED",
  roleMismatch: "ONBOARDING_ROLE_MISMATCH",
  upsertProfileFailed: "UPSERT_PROFILE_FAILED",
  upsertAdvertiserFailed: "UPSERT_ADVERTISER_PROFILE_FAILED",
  upsertInfluencerFailed: "UPSERT_INFLUENCER_PROFILE_FAILED",
  syncChannelsFailed: "SYNC_CHANNELS_FAILED",
} as const;

export type OnboardingErrorCode =
  (typeof onboardingErrorCodes)[keyof typeof onboardingErrorCodes];

