export const ANALYSIS_WARNINGS = {
  poor_image_quality: "фото розмите, темне або нечітке",
  multiple_dishes: "на зображенні кілька окремих страв",
  hidden_ingredients:
    "соус, начинка або заправка ймовірно містять невидимі інгредієнти",
  weight_estimation_uncertain: "вагу порції неможливо оцінити надійно",
  not_food: "на зображенні немає їжі",
} as const;

export type AnalysisWarning = keyof typeof ANALYSIS_WARNINGS;

export const ANALYSIS_WARNING_CODES = Object.keys(
  ANALYSIS_WARNINGS,
) as AnalysisWarning[];
