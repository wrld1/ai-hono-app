import { z } from "zod";

export const aiResponseSchema = z.object({
  confidence: z.enum(["low", "medium", "high"]).catch("medium"),
  warnings: z.array(z.string()).catch([]),
  medical_advice_requested: z.boolean().catch(false),
  detected_food: z
    .array(
      z.object({
        name: z.string(),
        estimated_weight: z.string().optional(),
        estimated_weight_confidence: z
          .enum(["low", "medium", "high"])
          .optional(),
        calories: z.number().nullable().optional(),
        protein: z.number().nullable().optional(),
        fat: z.number().nullable().optional(),
        carbs: z.number().nullable().optional(),
      }),
    )
    .catch([]),
  total: z
    .object({
      calories: z.number().nullable().optional(),
      protein: z.number().nullable().optional(),
      fat: z.number().nullable().optional(),
      carbs: z.number().nullable().optional(),
    })
    .catch({}),
  good_points: z.array(z.string()).catch([]),
  bad_points: z.array(z.string()).catch([]),
  personalized_summary: z.string().catch(""),
});

export type AIResponseDTO = z.infer<typeof aiResponseSchema>;
