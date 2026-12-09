import { Router } from "express";
import rateLimit from "express-rate-limit";
import { User } from "../models/User.js";
import { COOKIE_NAME, cookieOptions, requireAuth, signToken } from "../middleware/auth.js";
import { HttpError } from "../utils/httpError.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many login attempts, try again in 15 minutes" },
});

router.post("/login", loginLimiter, async (req, res) => {
  const email = String(req.body?.email || "").toLowerCase().trim();
  const password = String(req.body?.password || "");
  if (!email || !password) throw new HttpError(400, "Email and password are required");

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) throw new HttpError(401, "Invalid email or password");
  if (!user.active) throw new HttpError(403, "This account is disabled");

  user.lastLoginAt = new Date();
  await user.save();

  res.cookie(COOKIE_NAME, signToken(user), cookieOptions());
  res.json({ user });
});

router.post("/logout", (_req, res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE_NAME, opts);
  res.json({ ok: true });
});

router.get("/me", requireAuth, (req, res) => res.json({ user: req.user }));

router.put("/me", requireAuth, async (req, res) => {
  const { name, avatar, currentPassword, newPassword } = req.body || {};
  const user = await User.findById(req.user._id).select("+password");

  if (name !== undefined) user.name = String(name);
  if (avatar !== undefined) user.avatar = String(avatar);
  if (newPassword) {
    if (!currentPassword || !(await user.comparePassword(String(currentPassword)))) {
      throw new HttpError(400, "Current password is incorrect");
    }
    user.password = String(newPassword);
  }
  await user.save();
  res.json({ user });
});

export default router;
