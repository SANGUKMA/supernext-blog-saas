import { z } from "zod";
import type { User } from "@supabase/supabase-js";
import { getSupabase, type AppContext } from "@/backend/hono/context";

const authorizationHeaderSchema = z
  .string()
  .regex(/^Bearer\s+.+$/i, "A valid bearer token is required.");

export type AuthenticatedUserResult =
  | {
      ok: true;
      user: User;
    }
  | {
      ok: false;
      reason: "MISSING_TOKEN" | "INVALID_TOKEN";
    };

export const extractAccessToken = (
  c: AppContext
): { ok: true; token: string } | { ok: false } => {
  const authHeader = c.req.header("authorization");
  const parsed = authorizationHeaderSchema.safeParse(authHeader);

  if (!parsed.success) {
    return { ok: false };
  }

  const token = parsed.data.replace(/^Bearer\s+/i, "");

  return { ok: true, token };
};

export const requireAuthenticatedUser = async (
  c: AppContext
): Promise<AuthenticatedUserResult> => {
  const tokenResult = extractAccessToken(c);

  if (!tokenResult.ok) {
    return { ok: false, reason: "MISSING_TOKEN" };
  }

  const supabase = getSupabase(c);
  const { data, error } = await supabase.auth.getUser(tokenResult.token);

  if (error || !data.user) {
    return { ok: false, reason: "INVALID_TOKEN" };
  }

  return { ok: true, user: data.user };
};

