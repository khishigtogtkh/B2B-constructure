import { Logger } from "@medusajs/framework/types";

type Email = {
  to: string;
  subject: string;
  /** Where its button goes. It can hold a secret, so it is never logged live. */
  link: string;
};

/**
 * The only place that sends emails. No mail account is connected yet: during
 * development the link is written to the terminal, and nothing is sent.
 */
export const sendEmail = async (email: Email, logger: Logger) => {
  if (process.env.NODE_ENV === "development") {
    logger.info(
      `Имэйл холбогдоогүй. "${email.subject}" → ${email.to}\n${email.link}`
    );
    return;
  }

  logger.error(`Имэйл холбогдоогүй тул "${email.subject}" илгээгээгүй.`);
};
