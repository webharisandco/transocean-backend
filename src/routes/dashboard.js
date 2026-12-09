import { Router } from "express";
import { resources } from "../resources/index.js";
import { User } from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/stats", async (_req, res) => {
  const counts = {};
  await Promise.all(
    [...resources.values()].map(async ({ def, model }) => (counts[def.key] = await model.countDocuments()))
  );
  res.json({ counts, users: await User.countDocuments() });
});

export default router;
