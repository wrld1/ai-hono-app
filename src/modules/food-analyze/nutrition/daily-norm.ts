import type { UserInfo } from "../dtos/analyze-request.dto.js";

export const ACTIVITY_LEVELS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
} as const;

export type ActivityLevel = keyof typeof ACTIVITY_LEVELS;

export const ACTIVITY_LEVEL_CODES = Object.keys(
  ACTIVITY_LEVELS,
) as ActivityLevel[];

export interface DailyNorm {
  bmr: number;
  calories: number;
  activityLevel: ActivityLevel;
}

const GENDER_OFFSET = {
  male: 5,
  female: -161,
  other: -78,
} as const;

export function calculateDailyNorm(userInfo: UserInfo): DailyNorm | null {
  const { age, weightKg, heightCm } = userInfo;
  if (!age || !weightKg || !heightCm) return null;

  const bmr =
    10 * weightKg +
    6.25 * heightCm -
    5 * age +
    GENDER_OFFSET[userInfo.gender ?? "other"];

  const activityLevel = userInfo.activityLevel ?? "moderate";

  return {
    bmr: Math.round(bmr),
    calories: Math.round(bmr * ACTIVITY_LEVELS[activityLevel]),
    activityLevel,
  };
}

export function percentOfDailyNorm(
  mealCalories: number | null | undefined,
  norm: DailyNorm | null,
): number | null {
  if (!norm || !mealCalories || mealCalories <= 0) return null;
  return Math.round((mealCalories / norm.calories) * 100);
}
