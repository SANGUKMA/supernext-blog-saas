export const applicationErrorCodes = {
  invalidPayload: "INVALID_APPLICATION_PAYLOAD",
  campaignNotFound: "CAMPAIGN_NOT_FOUND",
  campaignClosed: "CAMPAIGN_NOT_RECRUITING",
  alreadyApplied: "APPLICATION_ALREADY_EXISTS",
  createFailed: "CREATE_APPLICATION_FAILED",
  listFailed: "LIST_APPLICATIONS_FAILED",
  unauthorized: "APPLICATION_UNAUTHORIZED",
  updateNotAllowed: "APPLICATION_STATUS_UPDATE_NOT_ALLOWED",
  updateFailed: "UPDATE_APPLICATION_STATUS_FAILED",
  logFailed: "CREATE_SELECTION_LOG_FAILED",
} as const;

export type ApplicationErrorCode =
  (typeof applicationErrorCodes)[keyof typeof applicationErrorCodes];

