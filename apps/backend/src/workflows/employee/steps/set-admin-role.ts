import { IAuthModuleService } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";

export const setAdminRoleStep = createStep(
  "set-admin-role",
  async (
    input: { employeeId: string; customerId: string },
    { container }
  ): Promise<any> => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);

    const {
      data: [employee],
    } = await query.graph(
      {
        entity: "employee",
        fields: ["id", "is_admin", "customer.has_account"],
        filters: {
          id: input.employeeId,
        },
      },
      { throwIfKeyNotFound: true }
    );

    if (employee.customer?.has_account === false) {
      return new StepResponse(undefined, null);
    }

    const {
      data: [customer],
    } = await query.graph(
      {
        entity: "customer",
        fields: ["email"],
        filters: {
          id: input.customerId,
        },
      },
      { throwIfKeyNotFound: true }
    );

    if (!customer.email) {
      return new StepResponse(undefined, null);
    }

    const {
      data: [providerIdentity],
    } = await query.graph({
      entity: "provider_identity",
      fields: ["*"],
      filters: {
        provider: "emailpass",
        entity_id: customer.email,
      },
    });

    const authModuleService = container.resolve<IAuthModuleService>(
      Modules.AUTH
    );

    if (!providerIdentity) {
      return new StepResponse(undefined, null);
    }

    const previousMetadata = providerIdentity.user_metadata ?? null;

    await authModuleService.updateProviderIdentities([
      {
        id: providerIdentity.id,
        user_metadata: {
          role: "company_admin",
        },
      },
    ]);

    return new StepResponse(undefined, {
      id: providerIdentity.id,
      user_metadata: previousMetadata,
    });
  },
  async (
    previous: {
      id: string;
      user_metadata: Record<string, unknown> | null;
    } | null,
    { container }
  ) => {
    if (!previous) {
      return;
    }

    const authModuleService = container.resolve<IAuthModuleService>(
      Modules.AUTH
    );

    await authModuleService.updateProviderIdentities([
      {
        id: previous.id,
        user_metadata: previous.user_metadata ?? { role: null },
      },
    ]);
  }
);
