import { MedusaContainer } from "@medusajs/framework";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import {
  createApiKeysWorkflow,
  createSalesChannelsWorkflow,
  createShippingProfilesWorkflow,
  createStoresWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
} from "@medusajs/medusa/core-flows";
import setupAdmin from "../scripts/setup-admin";
import setupDashboard from "../scripts/setup-dashboard";
import setupMongolia from "../scripts/setup-mongolia";

/**
 * Fills an empty database with what the store can't work without, and nothing
 * else: products, categories and customers are added in the dashboard. It runs
 * once, as part of `medusa db:migrate`.
 */
export default async function initialDataSeed({
  container,
}: {
  container: MedusaContainer;
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);

  const {
    result: [salesChannel],
  } = await createSalesChannelsWorkflow(container).run({
    input: { salesChannelsData: [{ name: "Онлайн дэлгүүр" }] },
  });

  const {
    result: [apiKey],
  } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [
        { title: "Онлайн дэлгүүр", type: "publishable", created_by: "" },
      ],
    },
  });
  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: apiKey.id, add: [salesChannel.id] },
  });

  await createStoresWorkflow(container).run({
    input: {
      stores: [
        {
          name: "Барилга",
          supported_currencies: [{ currency_code: "mnt", is_default: true }],
          default_sales_channel_id: salesChannel.id,
        },
      ],
    },
  });

  await createShippingProfilesWorkflow(container).run({
    input: { data: [{ name: "Үндсэн", type: "default" }] },
  });

  await setupMongolia({ container });
  await setupDashboard({ container });

  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    await setupAdmin({ container });
  } else {
    logger.warn(
      "Админ үүсээгүй. .env файлд ADMIN_EMAIL, ADMIN_PASSWORD бичээд `pnpm admin:setup` ажиллуулна уу."
    );
  }

  // It isn't a secret: the storefront sends it from the browser
  logger.info(
    `Дэлгүүрийн .env файлд: NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=${apiKey.token}`
  );
}
