
const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
/**
 * Validates whether a given string adheres to basic email specifications.
 */
export function isValidEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const trimmed = email.trim();
  if (trimmed.length > 254) return false;
  return EMAIL_RE.test(trimmed);
}
/**
 * Sanitizes email addresses for consistent database lookup and storage.
 * Always normalizes the casing of the domain part.
 */
export function normaliseEmail(email: string): string {
  const trimmed = email.trim();
  return trimmed.toLowerCase();
}