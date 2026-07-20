import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { userInfoSchema } from "../../src/modules/food-analyze/dtos/analyze-request.dto.js";
import { analyzeFood } from "../../src/modules/food-analyze/food-analyze.service.js";
import { normalizeImage } from "../../src/modules/food-analyze/image-normalization.js";

const FIXTURES_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures",
);

const CONFIDENCE_ORDER = ["low", "medium", "high"];

interface GoldenExpectation {
  minCalories?: number;
  maxCalories?: number;
  mustDetect?: string[];
  mustIncludeIngredients?: string[];
  mustWarn?: string[];
  mustAlertAllergens?: string[];
  minConfidence?: "low" | "medium" | "high";
}

interface GoldenCase {
  description?: string;
  profile?: unknown;
  expect: GoldenExpectation;
}

function loadCases(): { name: string; imagePath: string; spec: GoldenCase }[] {
  let entries: string[];
  try {
    entries = readdirSync(FIXTURES_DIR);
  } catch {
    return [];
  }

  return entries
    .filter((file) => /\.(jpe?g|png|webp|heic)$/i.test(file))
    .map((file) => {
      const name = file.replace(/\.[^.]+$/, "");
      return {
        name,
        imagePath: path.join(FIXTURES_DIR, file),
        spec: JSON.parse(
          readFileSync(path.join(FIXTURES_DIR, `${name}.json`), "utf8"),
        ) as GoldenCase,
      };
    });
}

const includesAny = (haystack: string[], needle: string) =>
  haystack.some((value) => value.toLowerCase().includes(needle.toLowerCase()));

describe("golden set", async () => {
  const cases = loadCases();

  if (cases.length === 0) {
    it("набір порожній — див. tests/golden/README.md", () => {
      console.warn(
        "Golden set порожній: додай фото та .json у tests/golden/fixtures.",
      );
    });
    return;
  }

  for (const { name, imagePath, spec } of cases) {
    await it(`${name}: ${spec.description ?? ""}`, async () => {
      const image = await normalizeImage(readFileSync(imagePath));
      const profile = userInfoSchema.parse(spec.profile ?? {});
      const result = await analyzeFood(image, "image/jpeg", profile);

      const { expect: want } = spec;
      const names = result.detected_food.map((food) => food.name);
      const calories = result.total.calories ?? 0;

      if (want.minConfidence) {
        assert.ok(
          CONFIDENCE_ORDER.indexOf(result.confidence) >=
            CONFIDENCE_ORDER.indexOf(want.minConfidence),
          `confidence ${result.confidence} < ${want.minConfidence}`,
        );
      }

      if (want.minCalories !== undefined) {
        assert.ok(
          calories >= want.minCalories,
          `калорій ${calories} < ${want.minCalories}`,
        );
      }

      if (want.maxCalories !== undefined) {
        assert.ok(
          calories <= want.maxCalories,
          `калорій ${calories} > ${want.maxCalories}`,
        );
      }

      for (const expected of want.mustDetect ?? []) {
        assert.ok(
          includesAny(names, expected),
          `не знайдено "${expected}" серед [${names.join(", ")}]`,
        );
      }

      for (const expected of want.mustIncludeIngredients ?? []) {
        assert.ok(
          includesAny(result.ingredients_normalized, expected),
          `у складі немає "${expected}": [${result.ingredients_normalized.join(", ")}]`,
        );
      }

      for (const expected of want.mustWarn ?? []) {
        assert.ok(
          result.warnings.includes(expected as never),
          `немає warning "${expected}": [${result.warnings.join(", ")}]`,
        );
      }

      const alerted = result.allergy_alerts.map((alert) => alert.allergen);
      for (const expected of want.mustAlertAllergens ?? []) {
        assert.ok(
          alerted.includes(expected),
          `немає алерт-алергену "${expected}": [${alerted.join(", ")}]`,
        );
      }
    });
  }
});
