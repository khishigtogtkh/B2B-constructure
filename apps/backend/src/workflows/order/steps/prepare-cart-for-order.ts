import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";
import { getOrderingCompany } from "../../../utils/ordering-company";

type PrepareCartForOrderInput = {
  cart_id: string;
  customer_id: string;
  notes?: string;
};

/**
 * Checks that the customer can order the cart, and gathers what Barilga needs
 * for an order but customers aren't asked for: addresses and a shipping option.
 */
export const prepareCartForOrderStep = createStep(
  "prepare-cart-for-order",
  async (input: PrepareCartForOrderInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const {
      data: [cart],
    } = await query.graph({
      entity: "cart",
      fields: [
        "id",
        "customer_id",
        "currency_code",
        "completed_at",
        "items.id",
        "items.title",
        "items.product_title",
        "items.requires_shipping",
        "items.variant.product.shipping_profile.id",
        "payment_collection.id",
      ],
      filters: { id: input.cart_id },
    });

    // Carts that were filled before logging in don't have a customer yet
    if (!cart || (cart.customer_id && cart.customer_id !== input.customer_id)) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Сагс олдсонгүй.");
    }

    const { customer, company } = await getOrderingCompany(
      input.customer_id,
      container
    );

    if (!cart.completed_at && !cart.items?.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Таны сагс хоосон байна."
      );
    }

    if (cart.currency_code !== "mnt") {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Сагсны үнэ хуучирсан байна. Сагсаа хоослоод бараагаа дахин нэмнэ үү."
      );
    }

    const { data: shippingOptions } = await query.graph({
      entity: "shipping_option",
      fields: [
        "id",
        "shipping_profile_id",
        "service_zone.fulfillment_set.type",
      ],
    });
    const pickup = shippingOptions.find(
      (option) => option.service_zone?.fulfillment_set?.type === "pickup"
    );

    if (!pickup) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        "Агуулахаас авах тохиргоо хийгдээгүй байна. Борлуулагчтай холбогдоно уу."
      );
    }

    // Pickup only covers products of its own shipping profile. The dashboard's
    // product form sets it, but a product added in another way may lack it.
    const uncovered = (cart.items ?? []).flatMap((item) =>
      item?.requires_shipping &&
      item.variant?.product?.shipping_profile?.id !== pickup.shipping_profile_id
        ? [item.product_title ?? item.title]
        : []
    );

    if (!cart.completed_at && uncovered.length) {
      const names = [...new Set(uncovered)].map((name) => `«${name}»`);
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `${names.join(
          ", "
        )} барааг одоогоор захиалах боломжгүй байна. Сагснаасаа хасах эсвэл борлуулагчтай холбогдоно уу.`
      );
    }

    const address = {
      first_name: customer.first_name ?? "",
      last_name: customer.last_name ?? "",
      company: company.name,
      address_1: company.address ?? "",
      city: company.city ?? "",
      phone: company.phone || customer.phone || "",
      country_code: "mn",
    };

    return new StepResponse({
      is_completed: !!cart.completed_at,
      has_payment_collection: !!cart.payment_collection?.id,
      shipping_option_id: pickup.id,
      update: {
        id: cart.id,
        email: customer.email ?? company.email,
        shipping_address: address,
        billing_address: address,
        metadata: { company_id: company.id, notes: input.notes ?? "" },
      },
    });
  }
);
