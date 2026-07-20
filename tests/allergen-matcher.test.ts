import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  detectAllergens,
  resolveUserAllergen,
  type DetectAllergensInput,
} from "../src/modules/food-analyze/allergens/allergen-matcher.js";

function detect(overrides: Partial<DetectAllergensInput> = {}) {
  return detectAllergens({
    userAllergies: [],
    ingredients: [],
    dishNames: [],
    aiRisks: [],
    ...overrides,
  });
}

const ids = (alerts: ReturnType<typeof detect>) =>
  alerts.map((alert) => alert.allergen).sort();

describe("resolveUserAllergen", () => {
  it("зіставляє пресети профілю зі словником", () => {
    assert.deepEqual(
      resolveUserAllergen("Лактоза").map((a) => a.id),
      ["milk"],
    );
    assert.deepEqual(
      resolveUserAllergen("Глютен").map((a) => a.id),
      ["gluten"],
    );
  });

  it("один пресет може означати кілька алергенів", () => {
    assert.deepEqual(
      resolveUserAllergen("Риба / Морепродукти")
        .map((a) => a.id)
        .sort(),
      ["crustaceans", "fish", "molluscs"],
    );
  });

  it("повертає порожньо для слова поза словником", () => {
    assert.deepEqual(resolveUserAllergen("полуниця"), []);
  });
});

describe("detectAllergens — випадки, які підрядковий пошук не ловив", () => {
  it("знаходить молоко в сирниках", () => {
    const alerts = detect({
      userAllergies: ["Лактоза"],
      ingredients: ["сир кисломолочний", "яйце куряче"],
      dishNames: ["Сирники"],
    });
    assert.deepEqual(ids(alerts), ["milk"]);
    assert.equal(alerts[0].likelihood, "likely");
  });

  it("знаходить молоко в капучино", () => {
    assert.deepEqual(
      ids(detect({ userAllergies: ["Лактоза"], dishNames: ["Капучино"] })),
      ["milk"],
    );
  });

  it("знаходить горіхи в Nutella", () => {
    assert.deepEqual(
      ids(
        detect({
          userAllergies: ["Горіхи"],
          ingredients: ["nutella", "пшеничне борошно"],
        }),
      ),
      ["tree_nuts"],
    );
  });

  it("знаходить рибу у вустерському соусі", () => {
    assert.deepEqual(
      ids(
        detect({
          userAllergies: ["Риба / Морепродукти"],
          ingredients: ["вустерський соус", "салат ромен"],
        }),
      ),
      ["fish"],
    );
  });

  it("знаходить кунжут у хумусі", () => {
    assert.deepEqual(
      ids(detect({ userAllergies: ["Кунжут"], ingredients: ["хумус"] })),
      ["sesame"],
    );
  });
});

describe("detectAllergens — хибні спрацювання", () => {
  it("маслини не є молочним продуктом", () => {
    assert.deepEqual(
      ids(
        detect({
          userAllergies: ["Лактоза"],
          ingredients: ["маслини", "оливкова олія"],
        }),
      ),
      [],
    );
  });

  it("сирий лосось не є сиром", () => {
    assert.deepEqual(
      ids(detect({ userAllergies: ["Лактоза"], ingredients: ["сирий лосось"] })),
      [],
    );
  });

  it("але сирів у множині не пропускає", () => {
    assert.deepEqual(
      ids(detect({ userAllergies: ["Лактоза"], ingredients: ["асорті сирів"] })),
      ["milk"],
    );
  });

  it("мовчить, якщо користувач не має цієї алергії", () => {
    assert.deepEqual(
      ids(detect({ userAllergies: ["Глютен"], ingredients: ["молоко"] })),
      [],
    );
  });
});

describe("detectAllergens — джерела та впевненість", () => {
  it("збіг у назві страви слабший за збіг у складі", () => {
    const byDish = detect({
      userAllergies: ["Глютен"],
      dishNames: ["Піца Маргарита"],
    });
    assert.equal(byDish[0].likelihood, "possible");

    const byIngredient = detect({
      userAllergies: ["Глютен"],
      ingredients: ["пшеничне борошно"],
    });
    assert.equal(byIngredient[0].likelihood, "likely");
  });

  it("бере ризик від моделі там, де словник безсилий", () => {
    const alerts = detect({
      userAllergies: ["Горіхи"],
      ingredients: ["соус песто домашній"],
      aiRisks: [
        {
          allergen: "горіхи",
          likelihood: "certain",
          reason: "песто традиційно містить кедрові горіхи",
        },
      ],
    });

    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].likelihood, "certain");
    assert.deepEqual(alerts[0].sources.sort(), ["ai", "dictionary"]);
  });

  it("сортує найнебезпечніше першим", () => {
    const alerts = detect({
      userAllergies: ["Лактоза", "Глютен"],
      ingredients: ["вершкове масло"],
      dishNames: ["Тост"],
    });

    assert.deepEqual(
      alerts.map((a) => a.likelihood),
      ["likely", "possible"],
    );
  });

  it("працює з алергією поза словником", () => {
    const alerts = detect({
      userAllergies: ["полуниця"],
      ingredients: ["полуниця свіжа"],
    });
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].label, "полуниця");
  });
});
