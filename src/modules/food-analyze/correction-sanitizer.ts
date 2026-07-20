import { config } from "../../config.js";
import { CorrectionValidationError } from "./errors/food-analyze.errors.js";

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;
const ANGLE_BRACKETS = /[<>]/g;

export function sanitizeCorrection(raw: string): string {
  const cleaned = raw
    .replace(CONTROL_CHARS, " ")
    .replace(ANGLE_BRACKETS, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    throw new CorrectionValidationError("Текст виправлення порожній.");
  }

  if (cleaned.length > config.CORRECTION_MAX_LENGTH) {
    throw new CorrectionValidationError(
      `Виправлення задовге (максимум ${config.CORRECTION_MAX_LENGTH} символів).`,
    );
  }

  return cleaned;
}
