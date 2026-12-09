import { Router } from "express";
import { resources, sortFor } from "../resources/index.js";
import { HttpError } from "../utils/httpError.js";

/** Read-only, unauthenticated endpoints for the public website. */
const router = Router();

const activeFilter = (def) => (def.fields.some((f) => f.key === "active") ? { active: true } : {});

function load({ def, model }) {
  if (def.singleton) return model.findOne().sort({ createdAt: 1 }).lean();
  return model.find(activeFilter(def)).sort(sortFor(def)).lean();
}

// Everything for one page in a single request, e.g. GET /api/public/page/home
router.get("/page/:group", async (req, res) => {
  const entries = [...resources.values()].filter((r) => r.def.group === req.params.group);
  if (!entries.length) throw new HttpError(404, "Page not found");
  const data = {};
  await Promise.all(entries.map(async (e) => (data[e.def.key] = await load(e))));
  res.set("Cache-Control", "public, max-age=60");
  res.json(data);
});

router.get("/:resource", async (req, res) => {
  const entry = resources.get(req.params.resource);
  if (!entry) throw new HttpError(404, "Not found");
  res.set("Cache-Control", "public, max-age=60");
  res.json({ data: await load(entry) });
});

export default router;
