import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { failure, success, type HandlerResult } from "@/backend/http/response";

export const profileErrorCodes = {
  fetchFailed: "FETCH_PROFILE_FAILED",
  notFound: "PROFILE_NOT_FOUND",
  roleMismatch: "PROFILE_ROLE_MISMATCH",
} as const;

export type ProfileErrorCode =
  (typeof profileErrorCodes)[keyof typeof profileErrorCodes];

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export const loadProfileById = async (
  supabase: SupabaseClient<Database>,
  profileId: string
): Promise<HandlerResult<ProfileRow, ProfileErrorCode>> => {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .maybeSingle();

  if (error) {
    return failure(
      500,
      profileErrorCodes.fetchFailed,
      "프로필 정보를 불러오지 못했습니다.",
      error.message
    );
  }

  if (!data) {
    return failure(
      404,
      profileErrorCodes.notFound,
      "프로필 정보를 찾을 수 없습니다."
    );
  }

  return success(data);
};

export const ensureProfileRole = (
  profile: ProfileRow,
  role: Database["public"]["Enums"]["user_role"]
): HandlerResult<ProfileRow, ProfileErrorCode> => {
  if (profile.role !== role) {
    return failure(
      403,
      profileErrorCodes.roleMismatch,
      "요청을 수행할 권한이 없습니다."
    );
  }

  return success(profile);
};

