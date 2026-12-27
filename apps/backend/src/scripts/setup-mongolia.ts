import { ExecArgs } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import {
  createRegionsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows";
import { DEFAULT_REGION_STORE_POLICIES } from "../utils/region-store-policies";

const CURRENCY = "mnt";
const COUNTRY = "mn";
const WAREHOUSE = "Улаанбаатар агуулах";
const PICKUP = "Агуулахаас авах";

/**
 * Sets the store up for Mongolia: currency, region, tax, warehouse and pickup.
 * Existing records are left alone, so it can be run again. A new database gets
 * it from `src/migration-scripts/initial-data-seed.ts`.
 *
 * Usage: pnpm medusa exec ./src/scripts/setup-mongolia.ts
 */
export default async function setupMongolia({
  container,
}: Pick<ExecArgs, "container">) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const link = container.resolve(ContainerRegistrationKeys.LINK);

  // Store currency
  const {
    data: [store],
  } = await query.graph({
    entity: "store",
    fields: ["id", "default_sales_channel_id", "supported_currencies.*"],
  });
  const salesChannelId = store?.default_sales_channel_id;

  if (!salesChannelId) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "The store has no default sales channel. Run `pnpm medusa db:migrate` first."
    );
  }

  const currencies = (store.supported_currencies ?? []).flatMap((currency) =>
    currency ? [currency] : []
  );

  if (!currencies.some((c) => c.currency_code === CURRENCY && c.is_default)) {
    await updateStoresWorkflow(container).run({
      input: {
        selector: { id: store.id },
        update: {
          supported_currencies: [
            { currency_code: CURRENCY, is_default: true },
            ...currencies
              .filter((c) => c.currency_code !== CURRENCY)
              .map((c) => ({
                currency_code: c.currency_code,
                is_default: false,
              })),
          ],
        },
      },
    });
    logger.info("Made MNT the default currency.");
  }

  // Region
  const { data: regions } = await query.graph({
    entity: "region",
    fields: ["id", "countries.iso_2"],
  });

  if (!regions.some((r) => r.countries?.some((c) => c?.iso_2 === COUNTRY))) {
    await createRegionsWorkflow(container).run({
      input: {
        regions: [
          {
            name: "Монгол",
            currency_code: CURRENCY,
            countries: [COUNTRY],
            payment_providers: ["pp_system_default"],
            metadata: { ...DEFAULT_REGION_STORE_POLICIES, shipping_rate: 0 },
          },
        ],
      },
    });
    logger.info("Created the Mongolia region.");
  }

  // Tax region without a rate: the seller isn't a VAT payer
  const { data: taxRegions } = await query.graph({
    entity: "tax_region",
    fields: ["id"],
    filters: { country_code: COUNTRY },
  });

  if (!taxRegions.length) {
    await createTaxRegionsWorkflow(container).run({
      input: [{ country_code: COUNTRY, provider_id: "tp_system" }],
    });
    logger.info("Created the Mongolia tax region (0%).");
  }

  // Warehouse
  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: ["id"],
    filters: { name: WAREHOUSE },
  });
  let locationId = locations[0]?.id;

  if (!locationId) {
    const { result } = await createStockLocationsWorkflow(container).run({
      input: {
        locations: [
          {
            name: WAREHOUSE,
            address: {
              address_1: "",
              city: "Улаанбаатар",
              country_code: COUNTRY,
            },
          },
        ],
      },
    });
    locationId = result[0].id;

    await link.create({
      [Modules.STOCK_LOCATION]: { stock_location_id: locationId },
      [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
    });
    await linkSalesChannelsToStockLocationWorkflow(container).run({
      input: { id: locationId, add: [salesChannelId] },
    });
    logger.info(`Created the warehouse "${WAREHOUSE}".`);
  }

  // Pickup from the warehouse. There's no delivery yet, so orders always use it.
  const {
    data: [shippingProfile],
  } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
    filters: { type: "default" },
  });
  const { data: shippingOptions } = await query.graph({
    entity: "shipping_option",
    fields: ["id"],
    filters: { name: PICKUP },
  });

  if (!shippingOptions.length) {
    const fulfillmentModule = container.resolve(Modules.FULFILLMENT);
    const [existingSet] = await fulfillmentModule.listFulfillmentSets(
      { name: PICKUP },
      { relations: ["service_zones"] }
    );
    let fulfillmentSet = existingSet;

    if (!fulfillmentSet) {
      fulfillmentSet = await fulfillmentModule.createFulfillmentSets({
        name: PICKUP,
        type: "pickup",
        service_zones: [
          {
            name: "Монгол",
            geo_zones: [{ country_code: COUNTRY, type: "country" }],
          },
        ],
      });
      await link.create({
        [Modules.STOCK_LOCATION]: { stock_location_id: locationId },
        [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
      });
    }

    await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: PICKUP,
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: fulfillmentSet.service_zones[0].id,
          shipping_profile_id: shippingProfile.id,
          type: {
            label: PICKUP,
            description: "Төлбөр баталгаажсаны дараа агуулахаас авна.",
            code: "pickup",
          },
          prices: [{ currency_code: CURRENCY, amount: 0 }],
          rules: [
            { attribute: "enabled_in_store", value: "true", operator: "eq" },
            { attribute: "is_return", value: "false", operator: "eq" },
          ],
        },
      ],
    });
    logger.info(`Created the shipping option "${PICKUP}".`);
  }

  logger.info("Mongolia setup is complete.");
}
