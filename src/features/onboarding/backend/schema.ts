import { z } from "zod";

const userRoleSchema = z.enum(["advertiser", "influencer"]);
const snsPlatformSchema = z.enum([
  "naver_blog",
  "youtube",
  "instagram",
  "threads",
  "other",
]);

const baseOnboardingSchema = z.object({
  role: userRoleSchema,
  name: z.string().min(1, "이름은 필수입니다."),
  phone: z
    .string()
    .min(8, "연락처가 필요합니다.")
    .max(20, "연락처가 너무 깁니다."),
});

const advertiserSchema = baseOnboardingSchema.extend({
  role: z.literal("advertiser"),
  advertiser: z.object({
    companyName: z.string().min(1, "업체명을 입력하세요."),
    businessNumber: z.string().min(5, "사업자등록번호를 입력하세요."),
    location: z.string().min(1, "업체 위치를 입력하세요."),
    category: z.string().min(1, "카테고리를 입력하세요."),
    homepageUrl: z.string().url().optional().or(z.literal("").transform(() => undefined)),
  }),
});

const influencerSchema = baseOnboardingSchema.extend({
  role: z.literal("influencer"),
  influencer: z.object({
    birthdate: z
      .string()
      .refine((value) => !Number.isNaN(Date.parse(value)), "생년월일 형식이 올바르지 않습니다."),
    primaryChannel: snsPlatformSchema.optional(),
    bio: z.string().max(500).optional(),
  }),
  channels: z
    .array(
      z.object({
        platform: snsPlatformSchema,
        handle: z.string().min(1, "채널 별명을 입력하세요."),
        url: z.string().url("유효한 링크를 입력하세요."),
      })
    )
    .min(1, "최소 하나의 채널을 등록하세요.")
    .optional(),
});

export const OnboardingRequestSchema = z.discriminatedUnion("role", [
  advertiserSchema,
  influencerSchema,
]);

export type OnboardingRequest = z.infer<typeof OnboardingRequestSchema>;

