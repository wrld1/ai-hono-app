import {
  GoogleGenerativeAI,
  SchemaType,
  type Schema,
} from "@google/generative-ai";

export const aiSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    confidence: {
      type: SchemaType.STRING,
      format: "enum",
      enum: ["low", "medium", "high"],
    },
    warnings: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    medical_advice_requested: { type: SchemaType.BOOLEAN },
    detected_food: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          name: { type: SchemaType.STRING },
          estimated_weight: { type: SchemaType.STRING },
          estimated_weight_confidence: {
            type: SchemaType.STRING,
            format: "enum",
            enum: ["low", "medium", "high"],
          },
          calories: { type: SchemaType.NUMBER },
          protein: { type: SchemaType.NUMBER },
          fat: { type: SchemaType.NUMBER },
          carbs: { type: SchemaType.NUMBER },
        },
        required: ["name"],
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
    good_points: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
    },
    bad_points: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
    },
    personalized_summary: { type: SchemaType.STRING },
  },
  required: ["confidence", "detected_food", "total", "personalized_summary"],
};
