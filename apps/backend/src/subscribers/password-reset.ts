import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import {
  AuthWorkflowEvents,
  ContainerRegistrationKeys,
} from "@medusajs/framework/utils";
import { sendEmail } from "../utils/send-email";
import { getStoreUrl } from "../utils/store-url";

type PasswordReset = { entity_id: string; actor_type: string; token: string };

/** Sends customers the link to choose a new password. */
export default async function passwordResetHandler({
  event: { data },
  container,
}: SubscriberArgs<PasswordReset>) {
  if (data.actor_type !== "customer") return;

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const page = getStoreUrl("/reset-password");

  if (!page) {
    logger.error(
      "STORE_CORS дэлгүүрийн хаяггүй тул сэргээх холбоос үүссэнгүй."
    );
    return;
  }

  await sendEmail(
    {
      to: data.entity_id,
      subject: "Нууц үг сэргээх",
      // After the # it stays in the browser, out of the logs of any server
      link: `${page}#token=${data.token}`,
    },
    logger
  );
}

export const config: SubscriberConfig = {
  event: AuthWorkflowEvents.PASSWORD_RESET,
};
