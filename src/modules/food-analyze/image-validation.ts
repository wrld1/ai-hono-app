import { fileTypeFromBuffer } from "file-type";
import { config } from "../../config.js";
import { ImageValidationError } from "./errors/food-analyze.errors.js";

export const SUPPORTED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];

const supportedMimeTypes = new Set(SUPPORTED_MIME_TYPES);

export function assertDeclaredSizeWithinLimit(declaredSize: number): void {
  if (declaredSize > config.MAX_IMAGE_BYTES) {
    throw new ImageValidationError(
      `Зображення завелике (максимум ${Math.floor(config.MAX_IMAGE_BYTES / 1024 / 1024)} МБ).`,
      413,
    );
  }
}

export async function validateImageBuffer(buffer: Buffer) {
  assertDeclaredSizeWithinLimit(buffer.byteLength);

  if (buffer.byteLength === 0) {
    throw new ImageValidationError("Завантажений файл порожній.", 400);
  }

  const detected = await fileTypeFromBuffer(buffer);

  if (!detected || !supportedMimeTypes.has(detected.mime)) {
    throw new ImageValidationError(
      "Непідтримуваний формат файлу. Дозволені: JPEG, PNG, WebP, HEIC.",
      415,
    );
  }

  return detected.mime;
}
