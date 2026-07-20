import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY is required"),
  PORT: z.coerce.number().int().positive().default(3000),
  MODEL_PRIMARY: z.string().min(1).default("gemini-3.1-flash-lite"),
  MODEL_FALLBACK: z.string().min(1).default("gemini-2.5-flash"),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().positive().default(25_000),
  MAX_IMAGE_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(8 * 1024 * 1024),
  IMAGE_MAX_DIMENSION: z.coerce.number().int().positive().default(1280),
  IMAGE_JPEG_QUALITY: z.coerce.number().int().min(1).max(100).default(85),
  IMAGE_MAX_PIXELS: z.coerce.number().int().positive().default(50_000_000),

  ANALYSIS_SESSION_TTL_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(30 * 60_000),
  ANALYSIS_SESSION_MAX_ENTRIES: z.coerce.number().int().positive().default(200),
  CORRECTION_MAX_LENGTH: z.coerce.number().int().positive().default(300),
  CORRECTION_MAX_TURNS: z.coerce.number().int().positive().default(5),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid environment configuration:",
    z.flattenError(parsed.error).fieldErrors,
  );
  process.exit(1);
}

export const config = parsed.data;
