import { Router } from "express";
import { resources, publicDefinitions, pickFields, sortFor } from "../resources/index.js";
import { readOnlyFor, requireAuth, requireRole } from "../middleware/auth.js";
import { HttpError, escapeRegex } from "../utils/httpError.js";

const router = Router();
// Developers can read every section but not change anything.
router.use(requireAuth, requireRole("admin", "editor", "developer"), readOnlyFor("admin", "editor"));

router.get("/_meta", (_req, res) => res.json({ resources: publicDefinitions() }));

router.param("resource", (req, _res, next, key) => {
  const entry = resources.get(key);
  if (!entry) return next(new HttpError(404, `Unknown section "${key}"`));
  req.resource = entry;
  next();
});

// Singleton sections (e.g. "about") are one document: GET / PUT on the section path.
router.get("/:resource", async (req, res) => {
  const { def, model } = req.resource;

  if (def.singleton) {
    const item = await model.findOne().sort({ createdAt: 1 });
    return res.json({ item });
  }

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter = {};
  const searchable = def.fields.filter((f) => f.searchable).map((f) => f.key);
  if (req.query.search && searchable.length) {
    const rx = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = searchable.map((k) => ({ [k]: rx }));
  }
  const [items, total] = await Promise.all([
    model.find(filter).sort(sortFor(def)).skip((page - 1) * limit).limit(limit),
    model.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

router.put("/:resource", async (req, res) => {
  const { def, model } = req.resource;
  if (!def.singleton) throw new HttpError(400, "Use PUT /:resource/:id for this section");
  let item = await model.findOne().sort({ createdAt: 1 });
  if (!item) item = new model();
  item.set(pickFields(def, req.body));
  await item.save();
  res.json({ item });
});

const collectionOnly = (req, _res, next) =>
  req.resource.def.singleton ? next(new HttpError(400, "This section is a single entry")) : next();

router.get("/:resource/:id", collectionOnly, async (req, res) => {
  const item = await req.resource.model.findById(req.params.id);
  if (!item) throw new HttpError(404, "Item not found");
  res.json({ item });
});

router.post("/:resource", collectionOnly, async (req, res) => {
  const { def, model } = req.resource;
  const item = await model.create(pickFields(def, req.body));
  res.status(201).json({ item });
});

router.put("/:resource/:id", collectionOnly, async (req, res) => {
  const { def, model } = req.resource;
  const item = await model.findById(req.params.id);
  if (!item) throw new HttpError(404, "Item not found");
  item.set(pickFields(def, req.body));
  await item.save();
  res.json({ item });
});

router.delete("/:resource/:id", collectionOnly, async (req, res) => {
  const item = await req.resource.model.findByIdAndDelete(req.params.id);
  if (!item) throw new HttpError(404, "Item not found");
  res.json({ ok: true });
});

export default router;
