import crypto from "node:crypto";
import path from "node:path";
import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";

const { zone, apiKey, region, cdnUrl } = env.bunny;
const host = region ? `${region}.storage.bunnycdn.com` : "storage.bunnycdn.com";

export const bunnyConfigured = () => Boolean(zone && apiKey && cdnUrl);

function assertConfigured() {
  if (!bunnyConfigured()) {
    throw new HttpError(503, "Bunny storage is not configured. Set BUNNY_STORAGE_ZONE, BUNNY_STORAGE_API_KEY and BUNNY_CDN_URL.");
  }
}

const safeName = (name) => {
  const ext = path.extname(name).toLowerCase().replace(/[^a-z0-9.]/g, "");
  const base = path
    .basename(name, path.extname(name))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "file"}${ext}`;
};

/** Uploads a buffer and returns { path, url }. */
export async function uploadToBunny(buffer, originalName, folder = "uploads") {
  assertConfigured();
  const now = new Date();
  const dir = `${folder.replace(/[^a-z0-9/_-]/gi, "")}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  const filePath = `${dir}/${crypto.randomBytes(6).toString("hex")}-${safeName(originalName)}`;

  const res = await fetch(`https://${host}/${zone}/${filePath}`, {
    method: "PUT",
    headers: { AccessKey: apiKey, "Content-Type": "application/octet-stream" },
    body: buffer,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new HttpError(502, `Bunny upload failed (${res.status}) ${text}`.trim());
  }
  return { path: filePath, url: `${cdnUrl}/${filePath}` };
}

/** Accepts either a storage path or a full CDN URL. */
export async function deleteFromBunny(pathOrUrl) {
  assertConfigured();
  let filePath = String(pathOrUrl || "");
  if (filePath.startsWith(cdnUrl)) filePath = filePath.slice(cdnUrl.length);
  filePath = filePath.replace(/^\/+/, "");
  if (!filePath || filePath.includes("..")) throw new HttpError(400, "Invalid file path");

  const res = await fetch(`https://${host}/${zone}/${filePath}`, { method: "DELETE", headers: { AccessKey: apiKey } });
  if (!res.ok && res.status !== 404) throw new HttpError(502, `Bunny delete failed (${res.status})`);
}
