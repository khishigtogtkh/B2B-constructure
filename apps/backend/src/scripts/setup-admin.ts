import { ExecArgs } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
} from "@medusajs/framework/utils";
import { createUsersWorkflow } from "@medusajs/medusa/core-flows";
import { passwordProblem } from "../utils/password";

const PROVIDER = "emailpass";
const MIN_ADMIN_PASSWORD_LENGTH = 12;

const readLogin = () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";

  const problem = !/^\S+@\S+\.\S+$/.test(email)
    ? ".env файлд ADMIN_EMAIL-ийг зөв бичнэ үү."
    : password.length < MIN_ADMIN_PASSWORD_LENGTH
    ? `.env файлд ADMIN_PASSWORD-ийг ${MIN_ADMIN_PASSWORD_LENGTH}-оос дээш тэмдэгтээр бичнэ үү.`
    : passwordProblem(password, email);

  if (problem) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, problem);
  }
  return { email, password };
};

/**
 * Makes ADMIN_EMAIL and ADMIN_PASSWORD of the .env file a login to the
 * dashboard. Run it again after changing them: `pnpm admin:setup`.
 */
export default async function setupAdmin({
  container,
}: Pick<ExecArgs, "container">) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const authService = container.resolve(Modules.AUTH);
  const userService = container.resolve(Modules.USER);
  const { email, password } = readLogin();

  const findIdentity = async () => {
    const [identity] = await authService.listAuthIdentities(
      { provider_identities: { entity_id: email, provider: PROVIDER } },
      { take: 1 }
    );
    return identity;
  };

  const existing = await findIdentity();
  const { success, error } = existing
    ? await authService.updateProvider(PROVIDER, { entity_id: email, password })
    : await authService.register(PROVIDER, {
        url: "",
        headers: {},
        query: {},
        body: { email, password },
        protocol: "",
      });
  const identity = existing ?? (await findIdentity());

  if (!success || !identity) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      error ?? "The admin's password wasn't saved"
    );
  }

  let [user] = await userService.listUsers({ email });
  if (!user) {
    const { result } = await createUsersWorkflow(container).run({
      input: { users: [{ email }] },
    });
    user = result[0];
  }

  if (identity.app_metadata?.user_id !== user.id) {
    await authService.updateAuthIdentities({
      id: identity.id,
      app_metadata: { ...identity.app_metadata, user_id: user.id },
    });
  }
  logger.info(`Админ ${email} .env файлын нууц үгээр нэвтэрнэ.`);

  const others = (await userService.listUsers({})).filter(
    ({ id }) => id !== user.id
  );
  if (others.length) {
    logger.warn(
      `Өөр админ бас нэвтэрч чадна: ${others
        .map(({ email }) => email)
        .join(", ")}. Хэрэггүйг нь Тохиргоо → Хэрэглэгчид хэсгээс устгана уу.`
    );
  }
}
