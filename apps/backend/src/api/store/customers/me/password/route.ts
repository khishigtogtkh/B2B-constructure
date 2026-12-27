import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { AuthEvents, MedusaError, Modules } from "@medusajs/framework/utils";
import {
  passwordAttempts,
  TOO_MANY_ATTEMPTS,
} from "../../../../../utils/attempts";
import { passwordProblem } from "../../../../../utils/password";
import { StoreChangePasswordType } from "../../validators";

const PROVIDER = "emailpass";

/** Changes the password of whoever is logged in and knows the current one. */
export const POST = async (
  req: AuthenticatedMedusaRequest<StoreChangePasswordType>,
  res: MedusaResponse
) => {
  const { current_password, new_password } = req.validatedBody;
  const authService = req.scope.resolve(Modules.AUTH);

  const [identity] = await authService.listProviderIdentities({
    auth_identity_id: req.auth_context.auth_identity_id,
    provider: PROVIDER,
  });
  if (!identity) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Таны бүртгэл нууц үггүй байна."
    );
  }
  const email = identity.entity_id;

  // Together with logging in, so this isn't another way to guess it
  if (!passwordAttempts.take(email)) {
    return res.status(429).json({ message: TOO_MANY_ATTEMPTS });
  }

  const { success } = await authService.authenticate(PROVIDER, {
    url: req.url,
    headers: {},
    query: {},
    body: { email, password: current_password },
    protocol: req.protocol,
  });
  if (!success) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Одоогийн нууц үг буруу байна"
    );
  }
  passwordAttempts.clear(email);

  const problem =
    current_password === new_password
      ? "Одоогийнхоос өөр нууц үг бичнэ үү"
      : passwordProblem(new_password, email);
  if (problem) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, problem);
  }

  const updated = await authService.updateProvider(PROVIDER, {
    entity_id: email,
    password: new_password,
  });
  if (!updated.success || !updated.authIdentity) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      updated.error ?? "The password wasn't changed"
    );
  }

  await req.scope.resolve(Modules.EVENT_BUS).emit({
    name: AuthEvents.CREDENTIALS_UPDATED,
    data: { auth_identity_id: updated.authIdentity.id, provider: PROVIDER },
  });

  res.json({ success: true });
};
