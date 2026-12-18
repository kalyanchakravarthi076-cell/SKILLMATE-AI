type LogSeverity = 'INFO' | 'WARNING' | 'ERROR';

const SENSITIVE_KEY_PATTERN =
  /(api[_-]?key|private[_-]?key|token|secret|password|authorization|resumeText|rawResume)/i;

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[Truncated]';
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (value.length > 500) {
      return `${value.slice(0, 200)}...[redacted_length_${value.length}]`;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        clean[k] = '[REDACTED]';
      } else {
        clean[k] = sanitizeValue(v, depth + 1);
      }
    }
    return clean;
  }
  return value;
}

function writeLog(severity: LogSeverity, message: string, context?: Record<string, unknown>): void {
  const entry = {
    severity,
    timestamp: new Date().toISOString(),
    service: 'skillmate-ai-api',
    message,
    ...(context ? { context: sanitizeValue(context) } : {})
  };
  const line = JSON.stringify(entry);
  if (severity === 'ERROR') {
    console.error(line);
  } else if (severity === 'WARNING') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (message: string, context?: Record<string, unknown>) => writeLog('INFO', message, context),
  warn: (message: string, context?: Record<string, unknown>) => writeLog('WARNING', message, context),
  error: (message: string, context?: Record<string, unknown>) => writeLog('ERROR', message, context)
};
