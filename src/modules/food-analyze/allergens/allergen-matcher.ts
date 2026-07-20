import { ALLERGENS, type AllergenDefinition } from "../constants/allergens.js";

export const LIKELIHOODS = ["possible", "likely", "certain"] as const;
export type Likelihood = (typeof LIKELIHOODS)[number];

export interface AllergyAlert {
  allergen: string;
  label: string;
  likelihood: Likelihood;
  matchedIn: string[];
  sources: ("dictionary" | "ai")[];
}

export interface AiAllergenRisk {
  allergen: string;
  likelihood: Likelihood;
  reason?: string;
}

export interface DetectAllergensInput {
  userAllergies: string[];
  ingredients: string[];
  dishNames: string[];
  aiRisks: AiAllergenRisk[];
}

const WORD_SPLIT = /[^\p{L}\p{N}-]+/u;

function toWords(text: string): string[] {
  return text.toLowerCase().split(WORD_SPLIT).filter(Boolean);
}

function containsAllergen(
  words: string[],
  allergen: AllergenDefinition,
): boolean {
  const excluded = new Set(allergen.excludedWords ?? []);

  return words.some(
    (word) =>
      !excluded.has(word) &&
      allergen.stems.some((stem) => word.startsWith(stem)),
  );
}

export function resolveUserAllergen(userAllergy: string): AllergenDefinition[] {
  const normalized = userAllergy.toLowerCase();

  return ALLERGENS.filter((allergen) =>
    allergen.userAliases.some((alias) => normalized.includes(alias)),
  );
}

function strongest(a: Likelihood, b: Likelihood): Likelihood {
  return LIKELIHOODS.indexOf(a) >= LIKELIHOODS.indexOf(b) ? a : b;
}

export function detectAllergens({
  userAllergies,
  ingredients,
  dishNames,
  aiRisks,
}: DetectAllergensInput): AllergyAlert[] {
  const alerts = new Map<string, AllergyAlert>();

  const add = (alert: AllergyAlert) => {
    const existing = alerts.get(alert.allergen);
    if (!existing) {
      alerts.set(alert.allergen, alert);
      return;
    }
    existing.likelihood = strongest(existing.likelihood, alert.likelihood);
    existing.matchedIn = [
      ...new Set([...existing.matchedIn, ...alert.matchedIn]),
    ];
    existing.sources = [...new Set([...existing.sources, ...alert.sources])];
  };

  const ingredientWords = ingredients.map((text) => ({
    text,
    words: toWords(text),
  }));
  const dishWords = dishNames.map((text) => ({ text, words: toWords(text) }));

  for (const userAllergy of userAllergies) {
    const definitions = resolveUserAllergen(userAllergy);

    if (definitions.length === 0) {
      const needle = userAllergy.toLowerCase().trim();
      if (!needle) continue;

      const matchedIn = [...ingredientWords, ...dishWords]
        .filter(({ text }) => text.toLowerCase().includes(needle))
        .map(({ text }) => text);

      if (matchedIn.length > 0) {
        add({
          allergen: needle,
          label: userAllergy,
          likelihood: "possible",
          matchedIn,
          sources: ["dictionary"],
        });
      }
      continue;
    }

    for (const definition of definitions) {
      const ingredientHits = ingredientWords
        .filter(({ words }) => containsAllergen(words, definition))
        .map(({ text }) => text);

      const dishHits = dishWords
        .filter(({ words }) => containsAllergen(words, definition))
        .map(({ text }) => text);

      if (ingredientHits.length === 0 && dishHits.length === 0) continue;

      add({
        allergen: definition.id,
        label: definition.label,
        likelihood: ingredientHits.length > 0 ? "likely" : "possible",
        matchedIn: [...new Set([...ingredientHits, ...dishHits])],
        sources: ["dictionary"],
      });
    }

    for (const risk of aiRisks) {
      const definitions = resolveUserAllergen(risk.allergen);
      const matchesUser =
        definitions.some((d) => resolveUserAllergen(userAllergy).includes(d)) ||
        risk.allergen.toLowerCase().includes(userAllergy.toLowerCase());

      if (!matchesUser) continue;

      const definition = definitions[0];
      add({
        allergen: definition?.id ?? risk.allergen.toLowerCase(),
        label: definition?.label ?? risk.allergen,
        likelihood: risk.likelihood,
        matchedIn: risk.reason ? [risk.reason] : [],
        sources: ["ai"],
      });
    }
  }

  return [...alerts.values()].sort(
    (a, b) =>
      LIKELIHOODS.indexOf(b.likelihood) - LIKELIHOODS.indexOf(a.likelihood),
  );
}
