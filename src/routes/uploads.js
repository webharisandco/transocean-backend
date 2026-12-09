import { Router } from "express";
import multer from "multer";
import { env } from "../config/env.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { uploadToBunny, deleteFromBunny } from "../services/bunny.js";
import { HttpError } from "../utils/httpError.js";

const router = Router();
router.use(requireAuth, requireRole("admin", "editor"));

const ALLOWED = /^(image\/(jpeg|png|webp|gif|svg\+xml|avif)|video\/(mp4|webm|quicktime)|application\/pdf)$/;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.test(file.mimetype) ? cb(null, true) : cb(new HttpError(400, `File type ${file.mimetype} is not allowed`)),
});

// multipart/form-data: file=<binary>, folder=<optional folder name>
router.post("/", upload.single("file"), async (req, res) => {
  if (!req.file) throw new HttpError(400, "No file received (form field must be named file)");
  const folder = String(req.body?.folder || "uploads");
  const result = await uploadToBunny(req.file.buffer, req.file.originalname, folder);
  res.status(201).json({ ...result, size: req.file.size, mimeType: req.file.mimetype });
});

router.delete("/", async (req, res) => {
  await deleteFromBunny(req.body?.path || req.body?.url);
  res.json({ ok: true });
});

export default router;
