export const campaignErrorCodes = {
  listFailed: "LIST_CAMPAIGNS_FAILED",
  fetchFailed: "FETCH_CAMPAIGN_FAILED",
  createFailed: "CREATE_CAMPAIGN_FAILED",
  categorySyncFailed: "SYNC_CAMPAIGN_CATEGORIES_FAILED",
  mediaSyncFailed: "SYNC_CAMPAIGN_MEDIA_FAILED",
  unauthorized: "CAMPAIGN_UNAUTHORIZED",
  invalidDateRange: "INVALID_DATE_RANGE",
} as const;

export type CampaignErrorCode =
  (typeof campaignErrorCodes)[keyof typeof campaignErrorCodes];

