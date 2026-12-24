/**
 * Quotes and purchase approvals aren't part of the store yet. The backend closes
 * their routes unless STORE_QUOTES_APPROVALS_ENABLED is "true", so turn both on
 * together.
 */
export const QUOTES_APPROVALS_ENABLED =
  process.env.NEXT_PUBLIC_QUOTES_APPROVALS_ENABLED === "true"
