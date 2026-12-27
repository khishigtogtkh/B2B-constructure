/** A page of the store as customers see it. Its address is the first origin. */
export const getStoreUrl = (path: string) => {
  const origin = process.env.STORE_CORS?.split(",")[0]?.trim();

  return origin?.startsWith("http") ? `${origin}/mn${path}` : null;
};
