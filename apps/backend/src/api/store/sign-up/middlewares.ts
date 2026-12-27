import { validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { StoreSignUp } from "./validators";

export const storeSignUpMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/store/sign-up",
    middlewares: [validateAndTransformBody(StoreSignUp)],
  },
];
