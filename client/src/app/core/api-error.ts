import { HttpErrorResponse } from '@angular/common/http';

/** Turns any HTTP failure into a message that is safe and useful to show the user. */
export function apiErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Cannot reach the server. Check your connection.';
    const body = err.error as {
      error?: { message?: string; details?: { message: string }[] };
    } | null;
    const first = body?.error?.details?.[0]?.message;
    return first ?? body?.error?.message ?? fallback;
  }
  return fallback;
}
