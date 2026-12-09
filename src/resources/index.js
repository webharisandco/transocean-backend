import mongoose from "mongoose";
import sanitizeHtml from "sanitize-html";
import { homeResources } from "./home.js";

const definitions = [...homeResources];

const TYPE_MAP = {
  text: String,
  textarea: String,
  richtext: String,
  url: String,
  image: String,
  video: String,
  select: String,
  number: Number,
  boolean: Boolean,
  date: Date,
  tags: [String],
  images: [String],
};

function buildShape(fields, path) {
  const shape = {};
  for (const f of fields) {
    if (f.type === "repeater") {
      const sub = new mongoose.Schema(buildShape(f.fields || [], `${path}.${f.key}`));
      shape[f.key] = { type: [sub], default: [] };
      continue;
    }
    const type = TYPE_MAP[f.type];
    if (!type) throw new Error(`Unknown field type "${f.type}" on ${path}.${f.key}`);
    if (Array.isArray(type)) {
      shape[f.key] = { type, default: f.default ?? [] };
      continue;
    }
    const spec = { type };
    if (type === String) spec.trim = true;
    if (f.required) spec.required = [true, `${f.label} is required`];
    if (f.options) spec.enum = f.options;
    if (f.default !== undefined) spec.default = f.default;
    shape[f.key] = spec;
  }
  return shape;
}

function buildSchema(def) {
  const schema = new mongoose.Schema(buildShape(def.fields, def.key), { timestamps: true });
  if (def.fields.some((f) => f.key === "order")) schema.index({ order: 1, createdAt: -1 });
  schema.set("toJSON", { transform: (_d, ret) => (delete ret.__v, ret) });
  return schema;
}

export const resources = new Map(
  definitions.map((def) => {
    const modelName = `Content_${def.key}`;
    const model = mongoose.models[modelName] || mongoose.model(modelName, buildSchema(def), `${def.group}_${def.key}`);
    return [def.key, { def, model }];
  })
);

/** Definitions safe to send to the frontend. */
export const publicDefinitions = () => definitions;

/**
 * Rich text is stored as HTML exactly as formatted in the editor, but only with
 * safe formatting tags, so the website can render it as-is without XSS risk.
 */
const RICH_TEXT_OPTIONS = {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "blockquote", "ul", "ol", "li", "h2", "h3", "h4", "a", "hr", "code"],
  allowedAttributes: { a: ["href", "target", "rel"] },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  transformTags: {
    a: (tag, attribs) => ({
      tagName: "a",
      attribs: attribs.target === "_blank" ? { ...attribs, rel: "noopener noreferrer" } : attribs,
    }),
  },
};

function cleanRichText(v) {
  if (v === null || v === undefined) return "";
  let html = String(v);
  // Plain text saved before the editor existed: keep its paragraphs and line breaks.
  const looksLikeHtml = new RegExp(`</?(${RICH_TEXT_OPTIONS.allowedTags.join("|")})\\b[^>]*>`, "i").test(html);
  if (!looksLikeHtml) {
    html = html
      .split(/\n{2,}/)
      .map((p) => `<p>${sanitizeHtml(p, { allowedTags: [], disallowedTagsMode: "escape" }).replace(/\n/g, "<br>")}</p>`)
      .join("");
  }
  const clean = sanitizeHtml(html, RICH_TEXT_OPTIONS).trim();
  // An empty editor still sends "<p></p>"; store that as empty so "required" works.
  return sanitizeHtml(clean, { allowedTags: [] }).trim() ? clean : "";
}

/** Keep only fields defined for the resource and coerce basic types. */
export function pickFields(def, body = {}) {
  const out = {};
  for (const f of def.fields) {
    if (!(f.key in body)) continue;
    let v = body[f.key];
    if (f.type === "repeater") {
      out[f.key] = (Array.isArray(v) ? v : [])
        .filter((item) => item && typeof item === "object")
        .map((item) => {
          const picked = pickFields({ fields: f.fields || [] }, item);
          if (item._id) picked._id = item._id;
          return picked;
        });
      continue;
    }
    if (f.type === "richtext") {
      out[f.key] = cleanRichText(v);
      continue;
    }
    if (f.type === "number") v = v === "" || v === null ? undefined : Number(v);
    else if (f.type === "boolean") v = v === true || v === "true";
    else if (f.type === "tags" || f.type === "images") v = Array.isArray(v) ? v.map(String).map((s) => s.trim()).filter(Boolean) : [];
    else if (f.type === "date") v = v ? new Date(v) : null;
    else if (v !== null && v !== undefined) v = String(v);
    if (f.type === "number" && Number.isNaN(v)) continue;
    out[f.key] = v;
  }
  return out;
}

export const sortFor = (def) =>
  def.fields.some((f) => f.key === "order") ? { order: 1, createdAt: -1 } : { createdAt: -1 };
