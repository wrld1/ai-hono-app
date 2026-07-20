import type { ContentfulStatusCode } from "hono/utils/http-status";

export abstract class AnalyzeError extends Error {
  abstract readonly httpStatus: ContentfulStatusCode;
  abstract readonly userMessage: string;

  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = new.target.name;
  }
}

export class ImageValidationError extends AnalyzeError {
  constructor(
    readonly userMessage: string,
    readonly httpStatus: 400 | 413 | 415,
  ) {
    super(userMessage);
  }
}

export class CorrectionValidationError extends AnalyzeError {
  readonly httpStatus = 400;

  constructor(readonly userMessage: string) {
    super(userMessage);
  }
}

export class AnalysisSessionNotFoundError extends AnalyzeError {
  readonly httpStatus = 404;
  readonly userMessage =
    "Сесія аналізу застаріла. Зробіть новий аналіз, щоб продовжити виправлення.";

  constructor(id: string) {
    super(`Analysis session ${id} not found or expired.`);
  }
}

export class ResponseValidationError extends AnalyzeError {
  readonly httpStatus = 502;
  readonly userMessage =
    "AI повернув відповідь у некоректному форматі. Спробуйте ще раз.";

  constructor(cause: unknown) {
    super("AI response did not match the expected schema.", { cause });
  }
}

export class TransportError extends AnalyzeError {
  readonly httpStatus: ContentfulStatusCode;
  readonly userMessage: string;

  constructor(
    readonly status: number | undefined,
    cause: unknown,
  ) {
    super(`Gemini request failed (status ${status ?? "timeout"}).`, { cause });

    const rateLimited = status === 429;
    this.httpStatus = rateLimited ? 429 : 503;
    this.userMessage = rateLimited
      ? "Перевищено ліміт запитів до AI. Будь ласка, спробуйте за хвилину."
      : "Сервери AI зараз перевантажені. Будь ласка, спробуйте пізніше.";
  }
}
