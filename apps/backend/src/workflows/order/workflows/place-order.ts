import {
  acquireLockStep,
  addShippingMethodToCartWorkflow,
  completeCartWorkflow,
  createPaymentCollectionForCartWorkflow,
  createPaymentSessionsWorkflow,
  releaseLockStep,
  transferCartCustomerWorkflow,
  updateCartWorkflow,
  useQueryGraphStep,
} from "@medusajs/medusa/core-flows";
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import { attachCompanyToOrderStep } from "../steps/attach-company-to-order";
import { prepareCartForOrderStep } from "../steps/prepare-cart-for-order";

type PlaceOrderInput = {
  cart_id: string;
  customer_id: string;
  notes?: string;
};

/**
 * Turns a company's cart into an order to be paid by invoice. Pickup and the
 * manual payment are filled in here, since the customer has no choice to make.
 * Running it again for the same cart returns the order it already created.
 */
export const placeOrderWorkflow = createWorkflow(
  "place-order",
  function (input: PlaceOrderInput) {
    acquireLockStep({ key: input.cart_id, timeout: 30, ttl: 120 });

    const cart = prepareCartForOrderStep(input);

    when("fill-in-cart", { cart }, ({ cart }) => !cart.is_completed).then(
      () => {
        transferCartCustomerWorkflow.runAsStep({
          input: { id: input.cart_id, customer_id: input.customer_id },
        });

        updateCartWorkflow.runAsStep({ input: cart.update });

        addShippingMethodToCartWorkflow.runAsStep({
          input: {
            cart_id: input.cart_id,
            options: [{ id: cart.shipping_option_id }],
          },
        });
      }
    );

    when(
      "create-missing-payment-collection",
      { cart },
      ({ cart }) => !cart.is_completed && !cart.has_payment_collection
    ).then(() => {
      createPaymentCollectionForCartWorkflow.runAsStep({
        input: { cart_id: input.cart_id },
      });
    });

    const { data: carts } = useQueryGraphStep({
      entity: "cart",
      fields: ["id", "payment_collection.id"],
      filters: { id: input.cart_id },
    }).config({ name: "get-payment-collection" });

    when("use-manual-payment", { cart }, ({ cart }) => !cart.is_completed).then(
      () => {
        createPaymentSessionsWorkflow.runAsStep({
          input: {
            payment_collection_id: transform(
              { carts },
              ({ carts }) => carts[0].payment_collection!.id
            ),
            provider_id: "pp_system_default",
          },
        });
      }
    );

    const order = completeCartWorkflow.runAsStep({
      input: { id: input.cart_id },
    });

    attachCompanyToOrderStep({
      order_id: order.id,
      customer_id: input.customer_id,
    });

    releaseLockStep({ key: input.cart_id });

    return new WorkflowResponse(order);
  }
);
