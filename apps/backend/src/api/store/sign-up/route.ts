import type { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import { MedusaError, Modules } from "@medusajs/framework/utils";
import { passwordProblem } from "../../../utils/password";
import { signUpCompanyWorkflow } from "../../../workflows/company/workflows";
import { StoreSignUpType } from "./validators";

/**
 * Registers a login, a customer and their company at once. When any of them
 * fails, for example since the company exists already, nothing is kept.
 */
export const POST = async (
  req: MedusaRequest<StoreSignUpType>,
  res: MedusaResponse
) => {
  const { email, password, contact_name, ...company } = req.validatedBody;

  const problem = passwordProblem(password, email);
  if (problem) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, problem);
  }

  const authService = req.scope.resolve(Modules.AUTH);
  const locking = req.scope.resolve(Modules.LOCKING);

  // Pressing the button twice may not undo what the first press did
  await locking.execute(
    `sign-up:${email}`,
    async () => {
      const { success, authIdentity } = await authService.register(
        "emailpass",
        {
          url: req.url,
          headers: {},
          query: {},
          body: { email, password },
          protocol: req.protocol,
        }
      );

      if (!success || !authIdentity) {
        throw new MedusaError(
          MedusaError.Types.DUPLICATE_ERROR,
          "Энэ имэйл бүртгэлтэй байна"
        );
      }

      try {
        await signUpCompanyWorkflow(req.scope).run({
          input: {
            auth_identity_id: authIdentity.id,
            customer: { email, first_name: contact_name, phone: company.phone },
            company: {
              ...company,
              email,
              currency_code: "mnt",
              country: "mn",
            },
          },
        });
      } catch (error) {
        // It belongs to nobody, or registering it wouldn't have worked
        await authService.deleteAuthIdentities([authIdentity.id]);
        throw error;
      }
    },
    { timeout: 10 }
  );

  res.status(201).json({ success: true });
};
