const WINDOW = 15 * 60 * 1000;
const MAX_KEYS = 10_000;

/**
 * Counts attempts per email for 15 minutes. It is kept in memory, so every
 * server counts on its own and starts over when it restarts.
 */
const countAttempts = (max: number) => {
  const attempts = new Map<string, { count: number; until: number }>();

  return {
    /** Counts one more. False when there were too many already. */
    take(key: string) {
      const now = Date.now();
      const current = attempts.get(key);

      if (current && current.until > now) {
        current.count++;
        return current.count <= max;
      }

      if (attempts.size >= MAX_KEYS) {
        for (const [key, { until }] of attempts) {
          if (until <= now) attempts.delete(key);
        }
      }
      attempts.set(key, { count: 1, until: now + WINDOW });
      return true;
    },
    clear(key: string) {
      attempts.delete(key);
    },
  };
};

/** Counted before the password is checked, and cleared when it was right. */
export const passwordAttempts = countAttempts(10);
export const resetLinkRequests = countAttempts(3);

export const TOO_MANY_ATTEMPTS =
  "Хэт олон оролдлоо. 15 минутын дараа дахин оролдох эсвэл нууц үгээ сэргээнэ үү.";
export const TOO_MANY_ADMIN_ATTEMPTS =
  "Хэт олон оролдлоо. 15 минутын дараа дахин оролдоно уу.";
