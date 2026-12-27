import { authenticate } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";

// Pictures are for everyone. The route checks the login for private files.
export const imagesMiddlewares: MiddlewareRoute[] = [
  {
    method: ["GET"],
    matcher: "/images/:file",
    middlewares: [
      authenticate("user", ["session", "bearer"], {
        allowUnauthenticated: true,
      }),
    ],
  },
];
