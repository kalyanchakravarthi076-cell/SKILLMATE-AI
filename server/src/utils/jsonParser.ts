export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/**
 * Strips markdown code fences and extracts the outermost JSON object or array
 * from an AI model response before validating with Zod.
 */
export function extractAndParseJson(rawText: string): unknown {
  if (!rawText || typeof rawText !== 'string') {
    throw new AppError('AI returned an empty response.', 502, 'AI_EMPTY_RESPONSE');
  }

  const trimmed = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    const firstBracket = trimmed.indexOf('[');
    const lastBracket = trimmed.lastIndexOf(']');

    let candidate = '';
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      if (firstBracket === -1 || firstBrace < firstBracket) {
        candidate = trimmed.slice(firstBrace, lastBrace + 1);
      } else if (lastBracket > firstBracket) {
        candidate = trimmed.slice(firstBracket, lastBracket + 1);
      }
    } else if (firstBracket !== -1 && lastBracket > firstBracket) {
      candidate = trimmed.slice(firstBracket, lastBracket + 1);
    }

    if (candidate) {
      try {
        return JSON.parse(candidate);
      } catch {
        // Fall through to structured error
      }
    }

    throw new AppError(
      'AI response was not valid JSON. Please retry your request.',
      502,
      'AI_MALFORMED_JSON'
    );
  }
}
