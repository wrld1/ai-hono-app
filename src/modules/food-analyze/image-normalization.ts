import sharp from "sharp";
import { config } from "../../config.js";
import { ImageValidationError } from "./errors/food-analyze.errors.js";

export const NORMALIZED_MIME_TYPE = "image/jpeg";

export async function normalizeImage(buffer: Buffer): Promise<Buffer> {
  try {
    return await sharp(buffer, { limitInputPixels: config.IMAGE_MAX_PIXELS })
      .rotate()
      .resize({
        width: config.IMAGE_MAX_DIMENSION,
        height: config.IMAGE_MAX_DIMENSION,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: config.IMAGE_JPEG_QUALITY, mozjpeg: true })
      .toBuffer();
  } catch (error) {
    console.warn("Image normalization failed:", error);
    throw new ImageValidationError(
      "Не вдалося обробити зображення. Спробуйте інше фото.",
      400,
    );
  }
}
