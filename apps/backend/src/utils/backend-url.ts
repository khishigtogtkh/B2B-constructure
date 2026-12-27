/** Where browsers reach this server, without a slash at the end. */
export const getBackendUrl = () =>
  (process.env.MEDUSA_BACKEND_URL || "http://localhost:9000").replace(
    /\/+$/,
    ""
  );
