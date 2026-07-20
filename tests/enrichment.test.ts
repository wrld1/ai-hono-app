import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { aiResponseSchema } from "../src/modules/food-analyze/dtos/ai-response.dto.js";
import { userInfoSchema } from "../src/modules/food-analyze/dtos/analyze-request.dto.js";
import { enrichAnalysis } from "../src/modules/food-analyze/food-analyze.enrichment.js";
import { PROMPT_VERSION } from "../src/modules/food-analyze/food-analyze.prompts.js";

const syrnyky = aiResponseSchema.parse({
  confidence: "high",
  warnings: ["hidden_ingredients"],
  detected_food: [{ name: "Сирники зі сметаною", calories: 520 }],
  ingredients_normalized: [
    "сир кисломолочний",
    "яйце куряче",
    "пшеничне борошно",
    "сметана",
  ],
  allergen_risk: [],
  total: { calories: 520, protein: 25, fat: 22, carbs: 48 },
  personalized_summary: "Ситний сніданок.",
});

const profile = userInfoSchema.parse({
  age: "30",
  gender: "Чоловіча",
  weightKg: "80",
  heightCm: "180",
  activityLevel: "moderate",
  allergies: ["Лактоза"],
});

describe("enrichAnalysis", () => {
  it("додає версію промпту до відповіді", () => {
    assert.equal(
      enrichAnalysis(syrnyky, profile).prompt_version,
      PROMPT_VERSION,
    );
  });

  it("знаходить алерген, якого модель не позначила", () => {
    const result = enrichAnalysis(syrnyky, profile);

    assert.deepEqual(
      result.allergy_alerts.map((a) => a.allergen),
      ["milk"],
    );
    assert.deepEqual(result.allergy_alerts[0].sources, ["dictionary"]);
    assert.ok(result.allergy_alerts[0].matchedIn.includes("сметана"));
  });

  it("рахує частку добової норми", () => {
    const result = enrichAnalysis(syrnyky, profile);

    assert.equal(result.daily_norm?.calories, 2759);
    assert.equal(result.daily_norm?.percent_of_norm, 19);
  });

  it("без ваги та зросту норми немає, але аналіз лишається", () => {
    const result = enrichAnalysis(
      syrnyky,
      userInfoSchema.parse({ age: "30", allergies: ["Лактоза"] }),
    );

    assert.equal(result.daily_norm, null);
    assert.equal(result.allergy_alerts.length, 1);
  });

  it("порожній профіль не дає жодних алертів", () => {
    const result = enrichAnalysis(syrnyky, userInfoSchema.parse({}));
    assert.deepEqual(result.allergy_alerts, []);
  });

  it("невідомий код warning від моделі не ламає розбір", () => {
    const parsed = aiResponseSchema.parse({
      ...syrnyky,
      warnings: ["totally_made_up_code"],
    });

    assert.deepEqual(parsed.warnings, ["poor_image_quality"]);
  });
});
