import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminStockItem } from "../../../api/admin/stock/[id]/route";
import type { AdminUpdateStockType } from "../../../api/admin/stock/validators";
import { sdk } from "../../lib/client";

// The dashboard's own keys, so its pages and lists refresh too
const STOCK = [["inventory_items"], ["inventory_item_levels"], ["products"]];

export const useStockItem = (id: string) =>
  useQuery({
    queryKey: ["inventory_items", "detail", id, "stock"],
    queryFn: () =>
      sdk.client.fetch<{ item: AdminStockItem }>(`/admin/stock/${id}`),
    // Orders change the stock without the dashboard knowing
    staleTime: 0,
  });

export const useUpdateStock = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: AdminUpdateStockType) =>
      sdk.client.fetch<{ item: AdminStockItem }>(`/admin/stock/${id}`, {
        method: "POST",
        body: input,
      }),
    onSuccess: () =>
      Promise.all(
        STOCK.map((queryKey) => queryClient.invalidateQueries({ queryKey }))
      ),
  });
};
