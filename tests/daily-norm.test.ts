import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateDailyNorm,
  percentOfDailyNorm,
} from "../src/modules/food-analyze/nutrition/daily-norm.js";

const MALE = {
  age: 30,
  gender: "male" as const,
  weightKg: 80,
  heightCm: 180,
  activityLevel: "moderate" as const,
};

describe("calculateDailyNorm", () => {
  it("рахує за Mifflin-St Jeor для чоловіка", () => {
    // 10*80 + 6.25*180 - 5*30 + 5 = 1780
    const norm = calculateDailyNorm(MALE);
    assert.equal(norm?.bmr, 1780);
    assert.equal(norm?.calories, Math.round(1780 * 1.55));
  });

  it("рахує за Mifflin-St Jeor для жінки", () => {
    // 10*60 + 6.25*165 - 5*30 - 161 = 1320.25
    const norm = calculateDailyNorm({
      age: 30,
      gender: "female",
      weightKg: 60,
      heightCm: 165,
      activityLevel: "sedentary",
    });
    assert.equal(norm?.bmr, 1320);
    assert.equal(norm?.calories, Math.round(1320.25 * 1.2));
  });

  it("без статі бере середню поправку", () => {
    const norm = calculateDailyNorm({ ...MALE, gender: undefined });
    assert.equal(norm?.bmr, 1780 - 5 - 78);
  });

  it("рівень активності змінює результат", () => {
    const sedentary = calculateDailyNorm({
      ...MALE,
      activityLevel: "sedentary",
    });
    const active = calculateDailyNorm({ ...MALE, activityLevel: "very_active" });
    assert.ok(active!.calories > sedentary!.calories);
  });

  it("без ваги або зросту повертає null замість здогадки", () => {
    assert.equal(calculateDailyNorm({ ...MALE, weightKg: undefined }), null);
    assert.equal(calculateDailyNorm({ ...MALE, heightCm: undefined }), null);
    assert.equal(calculateDailyNorm({ ...MALE, age: undefined }), null);
    assert.equal(calculateDailyNorm({}), null);
  });
});

describe("percentOfDailyNorm", () => {
  it("рахує частку норми", () => {
    const norm = calculateDailyNorm(MALE)!;
    assert.equal(percentOfDailyNorm(norm.calories / 2, norm), 50);
  });

  it("повертає null без норми або без калорій страви", () => {
    assert.equal(percentOfDailyNorm(500, null), null);
    assert.equal(percentOfDailyNorm(null, calculateDailyNorm(MALE)), null);
    assert.equal(percentOfDailyNorm(0, calculateDailyNorm(MALE)), null);
  });
});
