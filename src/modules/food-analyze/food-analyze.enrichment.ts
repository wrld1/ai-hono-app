import {
  detectAllergens,
  type AllergyAlert,
} from "./allergens/allergen-matcher.js";
import type { AIResponseDTO } from "./dtos/ai-response.dto.js";
import type { UserInfo } from "./dtos/analyze-request.dto.js";
import { PROMPT_VERSION } from "./food-analyze.prompts.js";
import {
  calculateDailyNorm,
  percentOfDailyNorm,
  type DailyNorm,
} from "./nutrition/daily-norm.js";

export interface AnalysisResult extends AIResponseDTO {
  prompt_version: string;
  analysis_id?: string;
  allergy_alerts: AllergyAlert[];
  daily_norm: {
    calories: number;
    percent_of_norm: number | null;
  } | null;
}

export function enrichAnalysis(
  ai: AIResponseDTO,
  userInfo: UserInfo,
  dailyNorm: DailyNorm | null = calculateDailyNorm(userInfo),
): AnalysisResult {
  const allergyAlerts = detectAllergens({
    userAllergies: userInfo.allergies ?? [],
    ingredients: ai.ingredients_normalized,
    dishNames: ai.detected_food.map((food) => food.name),
    aiRisks: ai.allergen_risk,
  });

  return {
    ...ai,
    prompt_version: PROMPT_VERSION,
    allergy_alerts: allergyAlerts,
    daily_norm: dailyNorm && {
      calories: dailyNorm.calories,
      percent_of_norm: percentOfDailyNorm(ai.total.calories, dailyNorm),
    },
  };
}
