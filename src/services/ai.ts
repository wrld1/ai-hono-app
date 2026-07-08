import { GoogleGenerativeAI } from "@google/generative-ai";
import * as dotenv from "dotenv";

dotenv.config();

const getApiKey = () => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    console.warn(
      "WARNING: GEMINI_API_KEY is not set in environment variables.",
    );
    return "";
  }
  return key;
};

export interface UserInfo {
  age?: string;
  gender?: string;
  allergies?: string[];
  concerns?: string[];
}

export async function analyzeFood(
  imageBuffer: Buffer,
  mimeType: string,
  userInfo: UserInfo,
  correctionPrompt?: string,
) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("API Key is missing. Cannot process AI request.");
  }

  const genAI = new GoogleGenerativeAI(apiKey);

  const prompt = `
You are an expert nutritionist AI. Your task is to analyze the provided food image and estimate its nutritional value.
You must strictly return a JSON object with the following schema:
{
  "detected_food": [
    {
      "name": "string (in Ukrainian)",
      "estimated_weight": "string (e.g. 150g)",
      "calories": number,
      "protein": number,
      "fat": number,
      "carbs": number
    }
  ],
  "total": {
    "calories": number,
    "protein": number,
    "fat": number,
    "carbs": number
  },
  "good_points": ["string (in Ukrainian)", "string"],
  "bad_points": ["string (in Ukrainian)", "string"],
  "personalized_summary": "string (in Ukrainian)"
}

User Profile Context:
- Вік: ${userInfo.age || "Невідомо"}
- Стать: ${userInfo.gender || "Невідомо"}
- Алергії: ${userInfo.allergies?.length ? userInfo.allergies.join(", ") : "Немає"}
- Скарги / Цілі: ${userInfo.concerns?.length ? userInfo.concerns.join(", ") : "Немає"}

Rules:
1. All text responses (names, points, summary) MUST be in Ukrainian.
2. Estimate weight and macros based on typical portions.
3. In 'good_points' and 'bad_points', provide insights on the food.
4. In 'personalized_summary', tailor the conclusion specifically to the user's age, gender, allergies, and concerns.
5. IF there is a risk of an allergen present in the food (based on user allergies), explicitly flag it in 'bad_points' and 'personalized_summary'.
6. DO NOT provide medical diagnoses. Add a disclaimer if necessary.
7. IF the image is NOT food, or you cannot recognize it, return the JSON structure with zeros and explain in 'personalized_summary' that you could not detect food.

${
  correctionPrompt
    ? `User Correction / Additional Context: "${correctionPrompt}"\nPlease adjust your analysis according to this correction.`
    : ""
}
`;

  const imageParts = [
    {
      inlineData: {
        data: imageBuffer.toString("base64"),
        mimeType: mimeType,
      },
    },
  ];

  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const result = await model.generateContent([prompt, ...imageParts]);
    return JSON.parse(result.response.text());
  } catch (error: any) {
    console.error(
      "Gemini AI Error with primary model (gemini-3.5-flash):",
      error.message,
    );

    console.log("Switching to fallback model (gemini-2.5-flash)...");
    try {
      const fallbackModel = genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
        generationConfig: { responseMimeType: "application/json" },
      });
      const fallbackResult = await fallbackModel.generateContent([
        prompt,
        ...imageParts,
      ]);
      return JSON.parse(fallbackResult.response.text());
    } catch (fallbackError: any) {
      console.error(
        "Gemini AI Error with fallback model:",
        fallbackError.message,
      );

      const errorStr = fallbackError.toString();
      if (
        errorStr.includes("503") ||
        errorStr.includes("overloaded") ||
        errorStr.includes("high demand")
      ) {
        throw new Error(
          "Сервери AI зараз перевантажені через високий попит. Будь ласка, спробуйте пізніше.",
        );
      } else if (errorStr.includes("404")) {
        throw new Error(
          "Модель AI тимчасово недоступна. Будь ласка, перевірте налаштування.",
        );
      } else {
        throw new Error(
          "Не вдалося проаналізувати страву через помилку AI-сервісу.",
        );
      }
    }
  }
}
