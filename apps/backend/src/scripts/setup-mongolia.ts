import { ExecArgs } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils";
import {
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateProductsWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows";
import { DEFAULT_REGION_STORE_POLICIES } from "../utils/region-store-policies";

const CURRENCY = "mnt";
const COUNTRY = "mn";
const WAREHOUSE = "Улаанбаатар агуулах";
const PICKUP = "Агуулахаас авах";

/** SKUs of the electronics that `initial-data-seed.ts` creates. */
const DEMO_SKUS = [
  "256-BLUE",
  "WEBCAM-BLACK",
  "PHONE-256-PURPLE",
  "ACME-MONITOR-WHITE",
  "HEADPHONE-BLACK",
  "KEYBOARD-BLACK",
  "MOUSE-BLACK",
  "SPEAKER-BLACK",
];

/** Trial products, prices and stock. Replace them with real ones in the admin. */
const PRODUCTS = [
  {
    title: "Плитаны цавуу A",
    handle: "plitany-tsavuu-a",
    category: "Заслын материал",
    description: "Шал, хананы плита наах хуурай хольц. Туршилтын бараа.",
    metadata: { "Зарах нэгж": "уут" },
    option: "Савлагаа",
    variants: [
      { value: "25 кг / уут", sku: "GLUE-A-25", price: 30000, stock: 150 },
      { value: "5 кг / уут", sku: "GLUE-A-05", price: 8000, stock: 40 },
    ],
  },
  {
    title: "Шалны плита B",
    handle: "shalny-plita-b",
    category: "Плита",
    description: "60 × 60 см хэмжээтэй шалны плита. Туршилтын бараа.",
    metadata: { "Зарах нэгж": "хайрцаг" },
    option: "Хэмжээ",
    variants: [
      { value: "60 × 60 см / хайрцаг", sku: "TILE-B-60", price: 48000, stock: 80 },
    ],
  },
];

/**
 * Sets the store up for Mongolia: currency, region, tax, warehouse, pickup,
 * categories and trial products. Existing records are left alone, so it can be run again.
 *
 * Usage: pnpm medusa exec ./src/scripts/setup-mongolia.ts
 */
export default async function setupMongolia({ container }: ExecArgs) {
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

  // Categories. Names are trimmed because some were typed with a leading tab.
  const { data: categories } = await query.graph({
    entity: "product_category",
    fields: ["id", "name"],
  });
  const categoryIds = new Map(categories.map((c) => [c.name.trim(), c.id]));
  const missingCategories = [
    ...new Set(PRODUCTS.map((p) => p.category)),
  ].filter((name) => !categoryIds.has(name));

  if (missingCategories.length) {
    const { result } = await createProductCategoriesWorkflow(container).run({
      input: {
        product_categories: missingCategories.map((name) => ({
          name,
          is_active: true,
        })),
      },
    });
    result.forEach((c) => categoryIds.set(c.name, c.id));
    logger.info(`Created categories: ${missingCategories.join(", ")}.`);
  }

  // Trial products
  const { data: existingProducts } = await query.graph({
    entity: "product",
    fields: ["handle"],
    filters: { handle: PRODUCTS.map((p) => p.handle) },
  });
  const existingHandles = new Set(existingProducts.map((p) => p.handle));
  const newProducts = PRODUCTS.filter((p) => !existingHandles.has(p.handle));

  if (newProducts.length) {
    await createProductsWorkflow(container).run({
      input: {
        products: newProducts.map((product) => ({
          title: product.title,
          handle: product.handle,
          description: product.description,
          metadata: product.metadata,
          status: ProductStatus.PUBLISHED,
          category_ids: [categoryIds.get(product.category)!],
          shipping_profile_id: shippingProfile?.id,
          sales_channels: [{ id: salesChannelId }],
          options: [
            {
              title: product.option,
              values: product.variants.map((v) => v.value),
            },
          ],
          variants: product.variants.map((v) => ({
            title: v.value,
            sku: v.sku,
            options: { [product.option]: v.value },
            manage_inventory: true,
            allow_backorder: false,
            prices: [{ currency_code: CURRENCY, amount: v.price }],
          })),
        })),
      },
    });
    logger.info(`Created ${newProducts.length} trial products.`);
  }

  // Opening stock, only for items that aren't stocked in the warehouse yet
  const stockBySku = new Map(
    PRODUCTS.flatMap((p) => p.variants).map((v) => [v.sku, v.stock])
  );
  const { data: inventoryItems } = await query.graph({
    entity: "inventory_item",
    fields: ["id", "sku", "location_levels.location_id"],
    filters: { sku: [...stockBySku.keys()] },
  });
  const unstocked = inventoryItems.filter(
    (item) =>
      !item.location_levels?.some((level) => level?.location_id === locationId)
  );

  if (unstocked.length) {
    await createInventoryLevelsWorkflow(container).run({
      input: {
        inventory_levels: unstocked.map((item) => ({
          inventory_item_id: item.id,
          location_id: locationId,
          stocked_quantity: stockBySku.get(item.sku!)!,
        })),
      },
    });
    logger.info(`Set the opening stock of ${unstocked.length} items.`);
  }

  // Hide the demo electronics. They stay in the admin as drafts.
  const { data: demoVariants } = await query.graph({
    entity: "product_variant",
    fields: ["product.id", "product.status"],
    filters: { sku: DEMO_SKUS },
  });
  const demoProductIds = [
    ...new Set(
      demoVariants.flatMap(({ product }) =>
        product?.status === ProductStatus.PUBLISHED ? [product.id] : []
      )
    ),
  ];

  if (demoProductIds.length) {
    await updateProductsWorkflow(container).run({
      input: {
        selector: { id: demoProductIds },
        update: { status: ProductStatus.DRAFT },
      },
    });
    logger.info(`Moved ${demoProductIds.length} demo products to draft.`);
  }

  logger.info("Mongolia setup is complete.");
}
