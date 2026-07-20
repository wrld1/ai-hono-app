import { z } from "zod";
import { LIKELIHOODS } from "../allergens/allergen-matcher.js";
import { ANALYSIS_WARNING_CODES } from "../constants/warnings.js";

const confidenceSchema = z.enum(["low", "medium", "high"]);

export const aiResponseSchema = z.object({
  confidence: confidenceSchema.catch("medium"),
  warnings: z
    .array(z.enum(ANALYSIS_WARNING_CODES).catch("poor_image_quality"))
    .catch([]),
  medical_advice_requested: z.boolean().catch(false),
  detected_food: z
    .array(
      z.object({
        name: z.string(),
        estimated_weight: z.string().optional(),
        estimated_weight_confidence: confidenceSchema.optional(),
        calories: z.number().nullable().optional(),
        protein: z.number().nullable().optional(),
        fat: z.number().nullable().optional(),
        carbs: z.number().nullable().optional(),
      }),
    )
    .catch([]),
  ingredients_normalized: z.array(z.string()).catch([]),
  allergen_risk: z
    .array(
      z.object({
        allergen: z.string(),
        likelihood: z.enum(LIKELIHOODS).catch("possible"),
        reason: z.string().optional(),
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
