import { GoogleGenerativeAI } from "@google/generative-ai";
import "dotenv/config";
import { aiResponseSchema } from "./dtos/ai-response.dto.js";
import { buildFoodAnalysisPrompt } from "./food-analyze.prompts.js";
import type { UserInfo } from "./types/food-analyze.types.js";
import { aiSchema } from "./food-analyze.schema.js";

export async function analyzeFood(
  imageBuffer: Buffer,
  mimeType: string,
  userInfo: UserInfo,
  correctionPrompt?: string,
) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Cannot process AI request.");
  }

  const genAI = new GoogleGenerativeAI(apiKey);

  const prompt = buildFoodAnalysisPrompt(userInfo, correctionPrompt);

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
      model: "gemini-3.1-flash-lite",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: aiSchema,
        temperature: 0.1,
      },
    });
    const result = await model.generateContent([prompt, ...imageParts]);
    const text = result.response.text().trim();
    const parsedJSON = JSON.parse(text);
    return aiResponseSchema.parse(parsedJSON);
  } catch (error: any) {
    console.error(
      "Gemini AI Error with primary model (gemini-3.1-flash-lite):",
      error.message,
    );

    console.log("Switching to fallback model (gemini-2.5-flash)...");
    try {
      const fallbackModel = genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: aiSchema,
          temperature: 0.1,
        },
      });
      const fallbackResult = await fallbackModel.generateContent([
        prompt,
        ...imageParts,
      ]);
      const text = fallbackResult.response.text().trim();
      const parsedJSON = JSON.parse(text);
      return aiResponseSchema.parse(parsedJSON);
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
