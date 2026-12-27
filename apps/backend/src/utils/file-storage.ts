import path from "path";

// A built server runs from .medusa/server, which every build replaces
const backendRoot = () =>
  process.cwd().replace(/[\\/]\.medusa[\\/]server$/, "");

/**
 * Where uploaded pictures are kept. It isn't inside the backend, since `medusa
 * develop` restarts whenever a file is added there.
 */
export const getImagesDir = () =>
  process.env.IMAGES_DIR ||
  path.join(backendRoot(), "../storefront/public/images");

/** Where files that only admins may open are kept, such as order exports. */
export const getPrivateFilesDir = () => path.join(backendRoot(), "private");
