import { QUOTE_MODULE } from "./src/modules/quote";
import { APPROVAL_MODULE } from "./src/modules/approval";
import { COMPANY_MODULE } from "./src/modules/company";
import { ORDER_NOTE_MODULE } from "./src/modules/order-note";
import { getBackendUrl } from "./src/utils/backend-url";
import { getImagesDir, getPrivateFilesDir } from "./src/utils/file-storage";
import { loadEnv, defineConfig, Modules } from "@medusajs/framework/utils";

loadEnv(process.env.NODE_ENV || "development", process.cwd());

const redisUrl = process.env.REDIS_URL;

/**
 * Keeps events, running workflows and locks in Redis, so a restart doesn't lose
 * them and several servers can share them. Without a REDIS_URL they stay in
 * memory, which is only good enough for tests.
 */
const redisModules: Record<string, { resolve: string; options: object }> = redisUrl
  ? {
      [Modules.EVENT_BUS]: {
        resolve: "@medusajs/medusa/event-bus-redis",
        options: {
          redisUrl,
          // A subscriber that failed is tried again, and done jobs are removed
          jobOptions: {
            attempts: 3,
            backoff: { type: "exponential", delay: 1000 },
            removeOnComplete: { age: 3600, count: 1000 },
            removeOnFail: { age: 7 * 24 * 3600, count: 1000 },
          },
        },
      },
      [Modules.WORKFLOW_ENGINE]: {
        resolve: "@medusajs/medusa/workflow-engine-redis",
        options: { redis: { redisUrl } },
      },
      [Modules.LOCKING]: {
        resolve: "@medusajs/medusa/locking",
        options: {
          providers: [
            {
              resolve: "@medusajs/medusa/locking-redis",
              id: "locking-redis",
              is_default: true,
              options: { redisUrl },
            },
          ],
        },
      },
    }
  : {};

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      // As long as the store keeps its cookie. The default is a day.
      jwtExpiresIn: "7d",
      cookieSecret: process.env.COOKIE_SECRET,
    },
  },
  modules: {
    ...redisModules,
    // Pictures are files in the storefront's public folder, and the database
    // keeps their URL. `src/api/images` serves them.
    [Modules.FILE]: {
      resolve: "@medusajs/medusa/file",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/file-local",
            id: "local",
            options: {
              upload_dir: getImagesDir(),
              private_upload_dir: getPrivateFilesDir(),
              backend_url: `${getBackendUrl()}/images`,
            },
          },
        ],
      },
    },
    [COMPANY_MODULE]: {
      resolve: "./modules/company",
    },
    [QUOTE_MODULE]: {
      resolve: "./modules/quote",
    },
    [APPROVAL_MODULE]: {
      resolve: "./modules/approval",
    },
    [ORDER_NOTE_MODULE]: {
      resolve: "./modules/order-note",
    },
  },
});
