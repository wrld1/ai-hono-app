import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { userInfoSchema } from "../src/modules/food-analyze/dtos/analyze-request.dto.js";

describe("userInfoSchema", () => {
  it("приймає старий формат клієнта: вік рядком, стать українською", () => {
    const parsed = userInfoSchema.parse({
      age: "30",
      gender: "Чоловіча",
      allergies: ["Лактоза"],
      concerns: [],
    });

    assert.equal(parsed.age, 30);
    assert.equal(parsed.gender, "male");
  });

  it("відкидає вік поза діапазоном замість того, щоб слати його в модель", () => {
    assert.equal(userInfoSchema.parse({ age: "999" }).age, undefined);
    assert.equal(userInfoSchema.parse({ age: "0" }).age, undefined);
    assert.equal(userInfoSchema.parse({ age: "abc" }).age, undefined);
    assert.equal(userInfoSchema.parse({ age: "" }).age, undefined);
  });

  it("приймає вагу з комою як десятковим роздільником", () => {
    assert.equal(userInfoSchema.parse({ weightKg: "72,5" }).weightKg, 72.5);
  });

  it("обмежує вагу та зріст фізично можливими значеннями", () => {
    assert.equal(userInfoSchema.parse({ weightKg: "3" }).weightKg, undefined);
    assert.equal(userInfoSchema.parse({ heightCm: "300" }).heightCm, undefined);
  });

  it("невідомий рівень активності не ламає весь профіль", () => {
    const parsed = userInfoSchema.parse({
      age: "25",
      activityLevel: "надзвичайний",
    });

    assert.equal(parsed.activityLevel, undefined);
    assert.equal(parsed.age, 25);
  });

  it("порожній профіль валідний", () => {
    assert.deepEqual(userInfoSchema.parse({}).allergies, undefined);
  });
});
