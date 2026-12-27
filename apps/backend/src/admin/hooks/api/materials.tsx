import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { AdminMaterial } from "../../../api/admin/materials/list-materials";
import type {
  AdminCreateMaterialType,
  AdminUpdateMaterialType,
} from "../../../api/admin/materials/validators";
import { latinHandle } from "../../../utils/latin-handle";
import { sdk } from "../../lib/client";

// The dashboard's own keys, so its lists refresh too
const LISTS = [["products"], ["inventory_items"], ["categories"]];

/**
 * Uploads pictures under a Latin name: Cyrillic ones arrive garbled, and can get
 * too long to be saved.
 */
const uploadPictures = async (pictures: File[]) => {
  const files = pictures.map((picture) => {
    const [, name, extension] = picture.name.match(/^(.*?)(\.\w+)?$/s) ?? [];
    return new File(
      [picture],
      `${latinHandle(name ?? "").slice(0, 80) || "zurag"}${(
        extension ?? ""
      ).toLowerCase()}`,
      { type: picture.type }
    );
  });
  return (await sdk.admin.upload.create({ files })).files;
};

export const useMaterials = (query: Record<string, string | number>) =>
  useQuery({
    // Under the dashboard's own product lists, to refresh along with them
    queryKey: ["products", "list", { materials: query }],
    queryFn: () =>
      sdk.client.fetch<{ materials: AdminMaterial[]; count: number }>(
        "/admin/materials",
        { query }
      ),
    placeholderData: keepPreviousData,
    // Orders change the stock without the dashboard knowing
    staleTime: 0,
  });

export type Material = {
  id: string;
  title: string;
  status: AdminMaterial["status"];
  description: string;
  metadata: Record<string, unknown> | null;
  categories: { id: string; name: string }[];
  /** The first one stands for the product. */
  images: { id?: string; url: string }[];
  variants: {
    id: string;
    name: string;
    sku: string | null;
    price: number | null;
    /** Null when it can't be changed here. */
    stock: number | null;
    reserved: number;
  }[];
  can_be_picked_up: boolean;
  store_url: string | null;
};

export const useMaterial = (id: string) =>
  useQuery({
    queryKey: ["products", "detail", id, "material"],
    queryFn: () =>
      sdk.client.fetch<{ material: Material }>(`/admin/materials/${id}`),
    // Orders change the stock without the dashboard knowing
    staleTime: 0,
  });

/** Saves the whole page of a product, uploading its new images first. */
export const useUpdateMaterial = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      images,
      ...input
    }: Omit<AdminUpdateMaterialType, "images"> & {
      images: { id?: string; url: string; file?: File }[];
    }) => {
      const files = images.flatMap(({ file }) => file ?? []);
      const uploaded = files.length ? await uploadPictures(files) : [];
      let next = 0;

      return sdk.client.fetch<{ material: Material }>(
        `/admin/materials/${id}`,
        {
          method: "POST",
          body: {
            ...input,
            images: images.map(({ id, url, file }) => ({
              id,
              url: file ? uploaded[next++].url : url,
            })),
          },
        }
      );
    },
    onSuccess: () =>
      Promise.all(
        LISTS.map((queryKey) => queryClient.invalidateQueries({ queryKey }))
      ),
  });
};

export const useDeleteMaterial = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => sdk.admin.product.delete(id),
    onSuccess: (_, id) =>
      Promise.all(
        LISTS.map((queryKey) =>
          queryClient.invalidateQueries({
            queryKey,
            // Its own page is still open, and would fail to load it again
            predicate: (query) => !query.queryKey.includes(id),
          })
        )
      ),
  });
};

export const useCreateMaterial = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      image,
      ...input
    }: Omit<AdminCreateMaterialType, "image_url"> & { image?: File }) => {
      const uploaded = image
        ? await uploadPictures([image])
        : undefined;

      return sdk.client.fetch<{ product: { id: string; title: string } }>(
        "/admin/materials",
        {
          method: "POST",
          body: { ...input, image_url: uploaded?.[0].url },
        }
      );
    },
    onSuccess: () =>
      Promise.all(
        LISTS.map((queryKey) => queryClient.invalidateQueries({ queryKey }))
      ),
  });
};
