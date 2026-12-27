import { ExecArgs } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils";

type Widgets = Record<string, { order?: number; hidden?: boolean }>;

const show = (ids: string[]): Widgets =>
  Object.fromEntries(ids.map((id, order) => [id, { order }]));

const hide = (ids: string[]): Widgets =>
  Object.fromEntries(ids.map((id) => [id, { hidden: true }]));

const nav = (path: string) => `core:nav:${path}`;
const navChild = (parent: string, path: string) =>
  `nav-child:${parent}:${path}`;
const settingsNav = (path: string) => `core:settings-nav:/settings/${path}`;
const section = (name: string) => `core:${name}`;

/**
 * The menus and page sections as every admin sees them, by the dashboard's
 * layout zone. Hidden entries keep working: the store still needs its region,
 * sales channel and API key. Fields inside the product forms can't be hidden
 * this way, see `src/admin/hidden-fields.css`.
 */
const LAYOUTS: Record<string, Widgets> = {
  sidebar: {
    ...show([
      "core:Searchbar",
      nav("/orders"),
      nav("/products"),
      nav("/inventory"),
      nav("/companies"),
    ]),
    ...hide([
      navChild("/products", "/collections"),
      navChild("/products", "/product-options"),
      navChild("/inventory", "/reservations"),
      nav("/customers"),
      nav("/promotions"),
      nav("/price-lists"),
    ]),
  },
  "settings.sidebar": {
    ...show(["store", "users", "locations"].map(settingsNav)),
    ...hide(
      [
        "roles",
        "policies",
        "audit-logs",
        "regions",
        "tax-regions",
        "return-reasons",
        "refund-reasons",
        "sales-channels",
        "product-types",
        "product-tags",
        "property-labels",
        "translations",
        "publishable-api-keys",
        "secret-api-keys",
        "workflows",
        "search",
      ].map(settingsNav)
    ),
  },
  // The `material-details` widget shows and changes all of it in one table
  "product.details": {
    ...show(["widget:material-details"]),
    ...hide(
      [
        "ProductGeneralSection",
        "ProductMediaSection",
        "ProductOptionSection",
        "ProductVariantSection",
        "MetadataSection",
        "JsonViewSection",
        "ProductSalesChannelSection",
        "ProductShippingProfileSection",
        "ProductOrganizationSection",
        "ProductAttributeSection",
      ].map(section)
    ),
  },
  // The `material-list` widget lists the products by category, price and stock
  "product.list": {
    ...show(["widget:material-list"]),
    ...hide([section("ProductListTable")]),
  },
  // The `category-list` widget shows the product counts and saves the order
  "product_category.list": {
    ...show(["widget:category-list"]),
    ...hide([section("CategoryListTable")]),
  },
  // The `category-details` widget shows and changes all of it in one table
  "product_category.details": {
    ...show(["widget:category-details"]),
    ...hide(
      [
        "CategoryGeneralSection",
        "CategoryProductSection",
        "CategoryOrganizeSection",
        "MetadataSection",
        "JsonViewSection",
      ].map(section)
    ),
  },
  // The `order-details` widget has a page for each kind of work on an order
  "order.details": {
    ...show(["widget:order-details"]),
    ...hide(
      [
        "OrderActiveEditSection",
        "ActiveOrderClaimSection",
        "ActiveOrderExchangeSection",
        "ActiveOrderReturnSection",
        "OrderGeneralSection",
        "OrderSummarySection",
        "OrderPaymentSection",
        "OrderFulfillmentSection",
        "MetadataSection",
        "JsonViewSection",
        "OrderCustomerSection",
        "OrderActivitySection",
      ].map(section)
    ),
  },
  // The `stock-details` widget shows and changes all of it in one table
  "inventory_item.details": {
    ...show(["widget:stock-details"]),
    ...hide(
      [
        "InventoryItemGeneralSection",
        "InventoryItemLocationLevelsSection",
        "InventoryItemReservationsSection",
        "MetadataSection",
        "JsonViewSection",
        "InventoryItemVariantsSection",
        "InventoryItemAttributeSection",
      ].map(section)
    ),
  },
  "location.details": hide([section("LocationsSalesChannelsSection")]),
  "store.details": hide(
    ["StoreCurrencySection", "StoreLocaleSection"].map(section)
  ),
};

/**
 * Reduces the dashboard to what the store uses. A zone that already has a layout
 * for everyone is left alone, so changes made in the dashboard stay.
 *
 * Run with `pnpm medusa exec ./src/scripts/setup-dashboard.ts`.
 */
export default async function setupDashboard({
  container,
}: Pick<ExecArgs, "container">) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const settings = container.resolve(Modules.SETTINGS);

  for (const [zone, widgets] of Object.entries(LAYOUTS)) {
    if (await settings.getSystemDefaultLayoutConfiguration(zone)) {
      logger.info(`"${zone}" already has a layout. Skipped.`);
      continue;
    }

    await settings.setSystemDefaultLayoutConfiguration(zone, { widgets });
    logger.info(`Set up the layout of "${zone}".`);
  }
}
