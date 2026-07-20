import { z } from "zod";
import { ACTIVITY_LEVEL_CODES } from "../nutrition/daily-norm.js";

function optionalNumber(min: number, max: number) {
  return z.preprocess((value) => {
    if (value === "" || value === null) return undefined;
    if (typeof value === "string") {
      const parsed = Number(value.replace(",", "."));
      return Number.isFinite(parsed) ? parsed : undefined;
    }
    return value;
  }, z.number().min(min).max(max).optional().catch(undefined));
}

const genderSchema = z.preprocess(
  (value) => {
    if (typeof value !== "string") return undefined;
    const normalized = value.trim().toLowerCase();
    if (["male", "чоловіча", "чоловік"].includes(normalized)) return "male";
    if (["female", "жіноча", "жінка"].includes(normalized)) return "female";
    return normalized === "" ? undefined : "other";
  },
  z.enum(["male", "female", "other"]).optional().catch(undefined),
);

export const userInfoSchema = z.object({
  age: optionalNumber(1, 120),
  gender: genderSchema,
  weightKg: optionalNumber(20, 400),
  heightCm: optionalNumber(80, 250),
  activityLevel: z.enum(ACTIVITY_LEVEL_CODES).optional().catch(undefined),
  allergies: z.array(z.string()).optional().catch([]),
  concerns: z.array(z.string()).optional().catch([]),
});

export type UserInfo = z.infer<typeof userInfoSchema>;
