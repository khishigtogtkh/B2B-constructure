import {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework";
import { MedusaError } from "@medusajs/framework/utils";
import { MiddlewareRoute } from "@medusajs/medusa";
import {
  passwordAttempts,
  resetLinkRequests,
  TOO_MANY_ADMIN_ATTEMPTS,
  TOO_MANY_ATTEMPTS,
} from "../../utils/attempts";
import { passwordProblem } from "../../utils/password";

const PROVIDER = "/auth/customer/emailpass";
const ADMIN_LOGIN = "/auth/user/emailpass";

/** The path as the router reads it, so no other spelling gets around this. */
const readPath = (req: MedusaRequest) => {
  try {
    return decodeURIComponent(req.originalUrl.split("?")[0])
      .toLowerCase()
      .replace(/\/+$/, "");
  } catch {
    return "";
  }
};

/** Only to compare with, the token itself is checked after this. */
const emailInResetToken = (req: MedusaRequest) => {
  try {
    const payload = req.headers.authorization!.split(".")[1];
    const { entity_id } = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    );
    return typeof entity_id === "string" ? entity_id : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Runs before Barilga's own customer login routes. A reset link works once, so
 * a password that can't be used has to be refused before it's spent.
 */
const guardCustomerLogin = (
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) => {
  const path = readPath(req);
  if (!path.startsWith(PROVIDER)) return next();

  const body = (req.body ?? {}) as Record<string, unknown>;
  // Emails are told apart by case in the database, but not by people.
  for (const key of ["email", "identifier"]) {
    if (typeof body[key] === "string") {
      body[key] = body[key].trim().toLowerCase();
    }
  }
  const email = String(body.email ?? "");

  switch (path.slice(PROVIDER.length)) {
    case "": {
      if (!passwordAttempts.take(email)) {
        return res.status(429).json({ message: TOO_MANY_ATTEMPTS });
      }
      res.on("finish", () => {
        if (res.statusCode === 200) passwordAttempts.clear(email);
      });
      return next();
    }
    case "/reset-password": {
      // Answers the same as always, so nobody learns which emails exist.
      return resetLinkRequests.take(String(body.identifier ?? ""))
        ? next()
        : res.sendStatus(201);
    }
    case "/register":
    case "/update": {
      const owner = email || emailInResetToken(req);
      const problem = passwordProblem(body.password, owner);
      if (problem) {
        return next(new MedusaError(MedusaError.Types.INVALID_DATA, problem));
      }
      res.on("finish", () => {
        if (res.statusCode === 200 && owner) passwordAttempts.clear(owner);
      });
      return next();
    }
    default:
      return next();
  }
};

/** Limits guessing the password of an admin, as it does for customers. */
const guardAdminLogin = (
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) => {
  if (readPath(req) !== ADMIN_LOGIN) return next();

  const { email } = (req.body ?? {}) as Record<string, unknown>;
  // Counted apart from a customer who has the same email
  const key = `admin:${String(email ?? "").trim().toLowerCase()}`;

  if (!passwordAttempts.take(key)) {
    return res.status(429).json({ message: TOO_MANY_ADMIN_ATTEMPTS });
  }
  res.on("finish", () => {
    if (res.statusCode === 200) passwordAttempts.clear(key);
  });
  return next();
};

// A wildcard, since those run before Barilga's routes with parameters.
export const authMiddlewares: MiddlewareRoute[] = [
  { matcher: "/auth/*", middlewares: [guardCustomerLogin, guardAdminLogin] },
];
