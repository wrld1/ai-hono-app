import {
  GoogleGenerativeAI,
  GoogleGenerativeAIAbortError,
  GoogleGenerativeAIFetchError,
  type Part,
} from "@google/generative-ai";
import { config } from "../../config.js";
import {
  aiResponseSchema,
  type AIResponseDTO,
} from "./dtos/ai-response.dto.js";
import {
  ResponseValidationError,
  TransportError,
} from "./errors/food-analyze.errors.js";
import {
  enrichAnalysis,
  type AnalysisResult,
} from "./food-analyze.enrichment.js";
import { buildFoodAnalysisPrompt } from "./food-analyze.prompts.js";
import { aiSchema } from "./food-analyze.schema.js";
import { calculateDailyNorm } from "./nutrition/daily-norm.js";
import type { UserInfo } from "./types/food-analyze.types.js";

const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);

const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

function asTransportError(error: unknown): TransportError | null {
  if (error instanceof GoogleGenerativeAIFetchError) {
    return RETRYABLE_STATUSES.has(error.status ?? 0)
      ? new TransportError(error.status, error)
      : null;
  }
  if (error instanceof GoogleGenerativeAIAbortError) {
    return new TransportError(undefined, error);
  }
  return null;
}

async function callModel(
  model: string,
  parts: Part[],
  temperature: number,
): Promise<AIResponseDTO> {
  let text: string;
  try {
    const result = await genAI
      .getGenerativeModel(
        {
          model,
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: aiSchema,
            temperature,
          },
        },
        { timeout: config.GEMINI_TIMEOUT_MS },
      )
      .generateContent(parts);

    text = result.response.text();
  } catch (error) {
    throw asTransportError(error) ?? error;
  }

  try {
    return aiResponseSchema.parse(JSON.parse(text));
  } catch (error) {
    throw new ResponseValidationError(error);
  }
}

async function requestAnalysis(parts: Part[]): Promise<AIResponseDTO> {
  try {
    return await callModel(config.MODEL_PRIMARY, parts, 0.1);
  } catch (error) {
    if (error instanceof ResponseValidationError) {
      console.warn(`Schema mismatch on ${config.MODEL_PRIMARY}, retrying.`);
      return callModel(config.MODEL_PRIMARY, parts, 0);
    }

    if (error instanceof TransportError) {
      console.warn(
        `${error.message} Falling back to ${config.MODEL_FALLBACK}.`,
      );
      return callModel(config.MODEL_FALLBACK, parts, 0.1);
    }

    throw error;
  }
}

export async function analyzeFood(
  imageBuffer: Buffer,
  mimeType: string,
  userInfo: UserInfo,
  correctionPrompt?: string,
): Promise<AnalysisResult> {
  const dailyNorm = calculateDailyNorm(userInfo);

  const parts: Part[] = [
    { text: buildFoodAnalysisPrompt(userInfo, dailyNorm, correctionPrompt) },
    { inlineData: { data: imageBuffer.toString("base64"), mimeType } },
  ];

  const ai = await requestAnalysis(parts);

  return enrichAnalysis(ai, userInfo, dailyNorm);
}
