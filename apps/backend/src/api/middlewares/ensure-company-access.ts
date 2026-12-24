import {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaResponse,
} from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils";

/**
 * Only lets a customer through to the company they work for, and to employees
 * of that company. Anything else is "not found", so that IDs can't be probed.
 */
export const ensureCompanyAccess = (role: "member" | "admin") => {
  return async (
    req: AuthenticatedMedusaRequest,
    _res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    const { id, employeeId } = req.params;
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

    const {
      data: [customer],
    } = await query.graph({
      entity: "customer",
      fields: ["id", "employee.is_admin", "employee.company.id"],
      filters: { id: req.auth_context.actor_id },
    });

    if (!customer?.employee || customer.employee.company?.id !== id) {
      return next(
        new MedusaError(
          MedusaError.Types.NOT_FOUND,
          `Company with id: ${id} was not found`
        )
      );
    }

    if (role === "admin" && !customer.employee.is_admin) {
      return next(new MedusaError(MedusaError.Types.FORBIDDEN, "Forbidden"));
    }

    if (employeeId) {
      const {
        data: [employee],
      } = await query.graph({
        entity: "employee",
        fields: ["id", "company.id"],
        filters: { id: employeeId },
      });

      if (employee?.company?.id !== id) {
        return next(
          new MedusaError(
            MedusaError.Types.NOT_FOUND,
            `Employee with id: ${employeeId} was not found`
          )
        );
      }
    }

    return next();
  };
};
