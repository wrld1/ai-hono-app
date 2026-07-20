import { SchemaType, type Schema } from "@google/generative-ai";
import { ANALYSIS_WARNING_CODES } from "./constants/warnings.js";
import { LIKELIHOODS } from "./allergens/allergen-matcher.js";

const CONFIDENCE_LEVELS = ["low", "medium", "high"];

const confidenceSchema: Schema = {
  type: SchemaType.STRING,
  format: "enum",
  enum: CONFIDENCE_LEVELS,
};

export const aiSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    confidence: confidenceSchema,
    warnings: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.STRING,
        format: "enum",
        enum: [...ANALYSIS_WARNING_CODES],
      },
    },
    medical_advice_requested: { type: SchemaType.BOOLEAN },
    detected_food: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          name: { type: SchemaType.STRING },
          estimated_weight: { type: SchemaType.STRING },
          estimated_weight_confidence: confidenceSchema,
          calories: { type: SchemaType.NUMBER },
          protein: { type: SchemaType.NUMBER },
          fat: { type: SchemaType.NUMBER },
          carbs: { type: SchemaType.NUMBER },
        },
        required: ["name"],
      },
    },
    ingredients_normalized: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
    },
    allergen_risk: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          allergen: { type: SchemaType.STRING },
          likelihood: {
            type: SchemaType.STRING,
            format: "enum",
            enum: [...LIKELIHOODS],
          },
          reason: { type: SchemaType.STRING },
        },
        required: ["allergen", "likelihood"],
      },
    },
    total: {
      type: SchemaType.OBJECT,
      properties: {
        calories: { type: SchemaType.NUMBER },
        protein: { type: SchemaType.NUMBER },
        fat: { type: SchemaType.NUMBER },
        carbs: { type: SchemaType.NUMBER },
      },
    },
    good_points: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    bad_points: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    personalized_summary: { type: SchemaType.STRING },
  },
  required: [
    "confidence",
    "detected_food",
    "ingredients_normalized",
    "total",
    "personalized_summary",
  ],
};
