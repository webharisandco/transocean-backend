import { Router } from "express";
import { User, ROLES } from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { HttpError, escapeRegex } from "../utils/httpError.js";

const router = Router();
router.use(requireAuth, requireRole("admin"));

const pick = (body = {}) => {
  const out = {};
  for (const k of ["name", "email", "password", "role", "avatar", "active"]) {
    if (body[k] === undefined || body[k] === "") continue;
    out[k] = k === "active" ? body[k] === true || body[k] === "true" : String(body[k]);
  }
  if (out.role && !ROLES.includes(out.role)) throw new HttpError(400, "Invalid role");
  return out;
};

async function assertNotLastAdmin(user) {
  if (user.role !== "admin" || !user.active) return;
  const admins = await User.countDocuments({ role: "admin", active: true });
  if (admins <= 1) throw new HttpError(400, "There must be at least one active admin");
}

router.get("/", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }
  if (ROLES.includes(req.query.role)) filter.role = req.query.role;

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)), roles: ROLES });
});

router.get("/:id", async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, "User not found");
  res.json({ item: user });
});

router.post("/", async (req, res) => {
  const data = pick(req.body);
  if (!data.password) throw new HttpError(400, "Password is required");
  const user = await User.create(data);
  res.status(201).json({ item: user });
});

router.put("/:id", async (req, res) => {
  const user = await User.findById(req.params.id).select("+password");
  if (!user) throw new HttpError(404, "User not found");
  const data = pick(req.body);

  const losingAdmin = (data.role && data.role !== "admin") || data.active === false;
  if (losingAdmin) await assertNotLastAdmin(user);

  Object.assign(user, data);
  await user.save();
  res.json({ item: user });
});

router.delete("/:id", async (req, res) => {
  if (req.params.id === req.user._id.toString()) throw new HttpError(400, "You cannot delete your own account");
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, "User not found");
  await assertNotLastAdmin(user);
  await user.deleteOne();
  res.json({ ok: true });
});

export default router;
