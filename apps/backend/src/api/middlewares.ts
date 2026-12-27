import { allowFields } from "@medusajs/framework/http";
import { defineMiddlewares } from "@medusajs/medusa";
import { adminMiddlewares } from "./admin/middlewares";
import { authMiddlewares } from "./auth/middlewares";
import { imagesMiddlewares } from "./images/middlewares";
import { ignoreOutdatedToken } from "./middlewares/ignore-outdated-token";
import { storeMiddlewares } from "./store/middlewares";

export default defineMiddlewares({
  routes: [
    { matcher: "/store/*", middlewares: [ignoreOutdatedToken] },
    ...authMiddlewares,
    ...imagesMiddlewares,
    ...adminMiddlewares,
    ...storeMiddlewares,
    {
      matcher: "/store/customers/me",
      middlewares: [allowFields("employee")],
    },
    {
      matcher: "/store/carts",
      middlewares: [
        allowFields(
          "company",
          "company.approval_settings",
          "approvals",
          "approval_status"
        ),
      ],
    },
  ],
});
