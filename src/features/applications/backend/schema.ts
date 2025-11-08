import { z } from "zod";

export const CreateApplicationSchema = z.object({
  motivation: z
    .string()
    .trim()
    .min(1, "각오 한마디를 입력하세요.")
    .max(500, "500자 이내로 작성해주세요."),
  plannedVisitDate: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) =>
        !value ||
        (() => {
          const date = new Date(value);
          return !Number.isNaN(date.valueOf());
        })(),
      { message: "방문 예정일의 날짜 형식이 올바르지 않습니다." }
    ),
});

export type CreateApplicationPayload = z.infer<typeof CreateApplicationSchema>;

export const ApplicationStatusUpdateSchema = z.object({
  status: z.enum(["selected", "rejected"], {
    message: "선정 상태는 selected 또는 rejected만 가능합니다.",
  }),
  note: z
    .string()
    .trim()
    .max(500, "비고는 500자 이내로 작성해주세요.")
    .optional(),
});

export type ApplicationStatusUpdatePayload = z.infer<
  typeof ApplicationStatusUpdateSchema
>;

