import { Hono, type Context } from "hono";
import { config } from "../../config.js";
import { PROMPT_VERSION } from "./food-analyze.prompts.js";
import { analyzeFood, applyCorrection } from "./food-analyze.service.js";
import { userInfoSchema } from "./dtos/analyze-request.dto.js";
import {
  AnalyzeError,
  CorrectionValidationError,
} from "./errors/food-analyze.errors.js";
import { NORMALIZED_MIME_TYPE, normalizeImage } from "./image-normalization.js";
import {
  assertDeclaredSizeWithinLimit,
  validateImageBuffer,
} from "./image-validation.js";
import type { UserInfo } from "./types/food-analyze.types.js";

export const foodAnalyzeController = new Hono();

function handleAnalyzeError(c: Context, error: unknown) {
  if (error instanceof AnalyzeError) {
    console.warn(`${error.name}:`, error.message);
    return c.json({ error: error.userMessage }, error.httpStatus);
  }

  console.error("Analysis route error:", error);
  return c.json(
    { error: "Не вдалося проаналізувати страву через помилку сервісу." },
    500,
  );
}

foodAnalyzeController.get("/limits", (c) =>
  c.json({
    maxImageBytes: config.MAX_IMAGE_BYTES,
    correctionMaxLength: config.CORRECTION_MAX_LENGTH,
    correctionMaxTurns: config.CORRECTION_MAX_TURNS,
  }),
);

foodAnalyzeController.post("/:analysisId/correction", async (c) => {
  const analysisId = c.req.param("analysisId");

  try {
    const body = await c.req.json<{ correctionText?: unknown }>();
    const correctionText = body?.correctionText;

    if (typeof correctionText !== "string") {
      throw new CorrectionValidationError("Поле correctionText обов'язкове.");
    }

    const result = await applyCorrection(analysisId, correctionText);

    console.log("Correction applied:", {
      analysisId,
      promptVersion: result.prompt_version,
      confidence: result.confidence,
      allergyAlerts: result.allergy_alerts.map((a) => a.allergen),
    });

    return c.json(result);
  } catch (error) {
    return handleAnalyzeError(c, error);
  }
});

foodAnalyzeController.post("/", async (c) => {
  try {
    const body = await c.req.parseBody();

    const image = body["image"];
    if (!image || typeof image === "string") {
      return c.json({ error: "No valid image file uploaded." }, 400);
    }

    assertDeclaredSizeWithinLimit(image.size);

    const userInfoRaw = body["userInfo"] as string;
    let userInfo: UserInfo = {};
    if (userInfoRaw) {
      try {
        const parsed = JSON.parse(userInfoRaw);
        userInfo = userInfoSchema.parse(parsed);
      } catch {
        console.warn(
          "Could not parse/validate userInfo JSON, using empty profile.",
        );
        userInfo = {};
      }
    }

    const correctionPrompt = body["correctionPrompt"] as string | undefined;

    const arrayBuffer = await image.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const mimeType = await validateImageBuffer(buffer);
    const normalized = await normalizeImage(buffer);

    console.log("Analyze request:", {
      promptVersion: PROMPT_VERSION,
      mimeType,
      bytes: buffer.byteLength,
      normalizedBytes: normalized.byteLength,
      hasCorrection: Boolean(correctionPrompt),
      hasDailyNorm: Boolean(userInfo.weightKg && userInfo.heightCm),
    });

    const analysisResult = await analyzeFood(
      normalized,
      NORMALIZED_MIME_TYPE,
      userInfo,
      correctionPrompt,
    );

    console.log("Analyze result:", {
      promptVersion: analysisResult.prompt_version,
      confidence: analysisResult.confidence,
      warnings: analysisResult.warnings,
      allergyAlerts: analysisResult.allergy_alerts.map((a) => a.allergen),
      percentOfNorm: analysisResult.daily_norm?.percent_of_norm ?? null,
    });

    return c.json(analysisResult);
  } catch (error: unknown) {
    return handleAnalyzeError(c, error);
  }
});
