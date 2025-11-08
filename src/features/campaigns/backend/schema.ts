import { z } from "zod";

const isoDateString = z
  .string()
  .refine(
    (value) => {
      const date = new Date(value);
      return !Number.isNaN(date.valueOf());
    },
    { message: "유효한 날짜 형식이 아닙니다." }
  )
  .transform((value) => new Date(value).toISOString().slice(0, 10));

export const CampaignListQuerySchema = z
  .object({
    status: z
      .enum(["recruiting", "closed", "selected"])
      .optional(),
    keyword: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(50).optional(),
  })
  .default({});

export type CampaignListQuery = z.infer<typeof CampaignListQuerySchema>;

const campaignMediaSchema = z.object({
  url: z.string().url("이미지 URL이 올바르지 않습니다."),
  mediaType: z.string().default("image"),
  sortOrder: z.number().int().min(0).default(0),
});

export const CreateCampaignSchema = z
  .object({
    title: z.string().min(3, "체험단명을 입력하세요."),
    summary: z.string().optional(),
    description: z.string().min(1, "상세 설명을 입력하세요."),
    mission: z.string().min(1, "미션을 입력하세요."),
    benefits: z.string().min(1, "제공 혜택을 입력하세요."),
    storeInfo: z.string().min(1, "매장 정보를 입력하세요.").optional(),
    recruitmentStart: isoDateString,
    recruitmentEnd: isoDateString,
    capacity: z.coerce.number().int().min(1, "모집 인원은 1명 이상이어야 합니다."),
    categories: z.array(z.string().trim().min(1)).max(10).optional(),
    media: z.array(campaignMediaSchema).max(10).optional(),
  })
  .refine(
    (data) => data.recruitmentEnd >= data.recruitmentStart,
    {
      message: "모집 종료일은 모집 시작일 이후여야 합니다.",
      path: ["recruitmentEnd"],
    }
  );

export type CreateCampaignPayload = z.infer<typeof CreateCampaignSchema>;

