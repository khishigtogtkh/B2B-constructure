import { Modules } from "@medusajs/framework/utils";
import type { IProductModuleService } from "@medusajs/framework/types";
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk";

type RenameOptionValuesInput = {
  option_id: string;
  values: { id: string; from: string; to: string }[];
};

/** Renames in two rounds, as two values may be swapping their names. */
const rename = async (
  service: IProductModuleService,
  option_id: string,
  values: { id: string; to: string }[]
) => {
  for (const { id } of values) {
    await service.updateProductOptionValues(id, { value: id });
  }

  // Undoing a new variant leaves its option value behind, holding the name.
  // This refuses to delete one that a product still uses.
  const found = await service.listProductOptionValues({
    option_id,
    value: values.map(({ to }) => to),
  } as Parameters<IProductModuleService["listProductOptionValues"]>[0]);
  const leftovers = found.filter(({ id }) => !values.some((v) => v.id === id));

  if (leftovers.length) {
    await service.softDeleteProductOptionValues(leftovers.map(({ id }) => id));
  }

  for (const { id, to } of values) {
    await service.updateProductOptionValues(id, { value: to });
  }
};

/** Keeps the option values the same as the names of their variants. */
export const renameOptionValuesStep = createStep(
  "rename-option-values",
  async (input: RenameOptionValuesInput, { container }) => {
    const service = container.resolve(Modules.PRODUCT);
    const { option_id, values } = input;

    try {
      await rename(service, option_id, values);
    } catch (error) {
      // A step that fails isn't undone by the workflow
      await rename(
        service,
        option_id,
        values.map(({ id, from }) => ({ id, to: from }))
      );
      throw error;
    }

    return new StepResponse(undefined, input);
  },
  async (input, { container }) => {
    if (input) {
      await rename(
        container.resolve(Modules.PRODUCT),
        input.option_id,
        input.values.map(({ id, from }) => ({ id, to: from }))
      );
    }
  }
);
