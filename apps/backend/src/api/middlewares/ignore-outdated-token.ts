import {
  getAuthContextFromJwtToken,
  isTokenIssuedBeforeCredentialsUpdate,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";

/**
 * Logs out every device after a password change. Barilga does this for sessions
 * only, and the store logs in with tokens. The request goes on as a guest's.
 */
export const ignoreOutdatedToken = async (
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) => {
  if (!req.headers.authorization) return next();

  const { http } = req.scope.resolve(
    ContainerRegistrationKeys.CONFIG_MODULE
  ).projectConfig;
  const token = getAuthContextFromJwtToken(
    req.headers.authorization,
    http.jwtSecret!,
    ["bearer"],
    ["customer"],
    http.jwtPublicKey,
    http.jwtVerifyOptions ?? http.jwtOptions
  );
  if (!token?.auth_identity_id || !token.auth_provider) return next();

  const authService = req.scope.resolve(Modules.AUTH);
  const [providerIdentity] = await authService.listProviderIdentities(
    {
      auth_identity_id: token.auth_identity_id,
      provider: token.auth_provider,
    },
    { take: 1 }
  );
  const isOutdated = await isTokenIssuedBeforeCredentialsUpdate(authService, {
    authContext: token,
    authProvider: token.auth_provider,
    providerIdentity,
  });

  if (isOutdated) delete req.headers.authorization;
  return next();
};
