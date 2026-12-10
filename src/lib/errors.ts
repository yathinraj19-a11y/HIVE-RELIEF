/**
 * Typed domain error for HIVE RELIEF network, IndexedDB, and browser API fallbacks.
 */
export class SwarmError extends Error {
  public readonly code: string;
  public readonly causeError?: unknown;

  /**
   * Creates a structured `SwarmError`.
   * @param code Machine-readable error category code.
   * @param message Human-readable error explanation.
   * @param causeError Optional underlying caught exception.
   */
  constructor(code: string, message: string, causeError?: unknown) {
    super(message);
    this.name = 'SwarmError';
    this.code = code;
    this.causeError = causeError;
  }
}

/**
 * Extracts a safe, readable message from an unknown caught value.
 * @param err Unknown thrown value.
 * @param fallback Default message when `err` carries no string message.
 * @returns Safe error description string.
 */
export function getErrorMessage(err: unknown, fallback = 'Unexpected operation error'): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err.length > 0) return err;
  return fallback;
}

