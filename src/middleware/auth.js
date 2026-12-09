import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { HttpError } from "../utils/httpError.js";

export const COOKIE_NAME = "transocean_token";

export const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

export const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

/** Requires a valid token (cookie or Bearer header) belonging to an active user. */
export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = req.cookies?.[COOKIE_NAME] || (header.startsWith("Bearer ") ? header.slice(7) : null);
  if (!token) return next(new HttpError(401, "Not authenticated"));

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    return next(new HttpError(401, "Session expired, please log in again"));
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.active) return next(new HttpError(401, "Account not found or disabled"));
  req.user = user;
  next();
}

/** Lets read-only requests through for any listed role; writes need one of `writeRoles`. */
export const readOnlyFor =
  (...writeRoles) =>
  (req, _res, next) =>
    ["GET", "HEAD", "OPTIONS"].includes(req.method) || writeRoles.includes(req.user?.role)
      ? next()
      : next(new HttpError(403, "Your role is read-only"));

export const requireRole =
  (...roles) =>
  (req, _res, next) =>
    roles.includes(req.user?.role) ? next() : next(new HttpError(403, "You do not have permission for this action"));
