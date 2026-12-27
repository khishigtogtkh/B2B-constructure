import { validateAndTransformBody } from "@medusajs/framework";
import { MiddlewareRoute } from "@medusajs/medusa";
import { AdminCreateMaterial, AdminUpdateMaterial } from "./validators";

export const adminMaterialsMiddlewares: MiddlewareRoute[] = [
  {
    method: ["POST"],
    matcher: "/admin/materials",
    middlewares: [validateAndTransformBody(AdminCreateMaterial)],
  },
  {
    method: ["POST"],
    matcher: "/admin/materials/:id",
    middlewares: [validateAndTransformBody(AdminUpdateMaterial)],
  },
];
