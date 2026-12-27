import type { AdminOrder } from "@medusajs/framework/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminOrderNote } from "../../../api/admin/orders/[id]/internal-notes/route";
import { sdk } from "../../lib/client";

// The dashboard's own keys, so its pages and lists refresh too
const ORDERS = ["orders"];
const STOCK = [["products"], ["inventory_items"], ["reservations"]];

/** Changes an order, then reads again all that it could have changed. */
const useOrderMutation = <T,>(mutationFn: (input: T) => Promise<unknown>) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    // After a failure too, as another person may have changed it already
    onSettled: () =>
      Promise.all(
        [ORDERS, ...STOCK].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        )
      ),
  });
};

export const useMarkAsPaid = () =>
  useOrderMutation((paymentId: string) =>
    sdk.admin.payment.capture(paymentId, {})
  );

export const usePrepareItems = (orderId: string) =>
  useOrderMutation(
    async (
      items: { id: string; quantity: number; requires_shipping: boolean }[]
    ) => {
      // Barilga takes the two kinds separately
      for (const requiresShipping of [true, false]) {
        const group = items.filter(
          (item) => item.requires_shipping === requiresShipping
        );

        if (group.length) {
          await sdk.admin.order.createFulfillment(orderId, {
            items: group.map(({ id, quantity }) => ({ id, quantity })),
            no_notification: true,
          });
        }
      }
    }
  );

export const useHandOver = (orderId: string) =>
  useOrderMutation((fulfillmentId: string) =>
    sdk.admin.order.markAsDelivered(orderId, fulfillmentId, {
      no_notification: true,
    })
  );

export const useUndoPreparation = (orderId: string) =>
  useOrderMutation((fulfillmentId: string) =>
    sdk.admin.order.cancelFulfillment(orderId, fulfillmentId, {
      no_notification: true,
    })
  );

export const useCancelOrder = () =>
  useOrderMutation((order: Pick<AdminOrder, "id">) =>
    sdk.admin.order.cancel(order.id)
  );

const notesKey = (orderId: string) => [...ORDERS, "notes", orderId];

export const useOrderNotes = (orderId: string) =>
  useQuery({
    queryKey: notesKey(orderId),
    queryFn: () =>
      sdk.client.fetch<{ notes: AdminOrderNote[] }>(
        `/admin/orders/${orderId}/internal-notes`
      ),
  });

export const useCreateOrderNote = (orderId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (text: string) =>
      sdk.client.fetch<{ notes: AdminOrderNote[] }>(
        `/admin/orders/${orderId}/internal-notes`,
        { method: "POST", body: { text } }
      ),
    onSuccess: (data) => queryClient.setQueryData(notesKey(orderId), data),
  });
};
