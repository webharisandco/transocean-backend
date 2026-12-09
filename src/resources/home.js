/**
 * Home page sections. Each definition drives:
 *  - the Mongoose model (backend)
 *  - the admin form + table (frontend reads it from GET /api/content/_meta)
 *
 * Field types: text, textarea, richtext (formatted HTML, sanitized on save), url, number, boolean, image, images, video, select, tags, date,
 *   repeater (list of sub-items; give it its own `fields` array)
 * Flags: required, list (show as a table column), searchable, options (select), default, help
 * singleton: true → the section is a single document edited directly (no list).
 */
export const homeResources = [
  {
    key: "hero",
    group: "home",
    label: "Hero Banner",
    singular: "Slide",
    titleField: "title",
    fields: [
      { key: "title", label: "Title", type: "text", required: true, list: true, searchable: true },
      { key: "subtitle", label: "Subtitle", type: "text", searchable: true },
      { key: "description", label: "Description", type: "richtext" },
      { key: "mediaType", label: "Media type", type: "select", options: ["image", "video"], default: "image", list: true },
      { key: "image", label: "Image", type: "image", list: true },
      { key: "video", label: "Video", type: "video", help: "Used when media type is video" },
      { key: "ctaText", label: "Button text", type: "text" },
      { key: "ctaLink", label: "Button link", type: "url" },
      { key: "order", label: "Order", type: "number", default: 0, list: true },
      { key: "active", label: "Active", type: "boolean", default: true, list: true },
    ],
  },
  {
    key: "about",
    group: "home",
    label: "About Section",
    singleton: true,
    fields: [
      { key: "heading", label: "Heading", type: "text", required: true },
      { key: "subheading", label: "Sub heading", type: "richtext", rows: 6 },
      { key: "logos", label: "Logos", type: "images", help: "Upload one or more logos (shown in this order)" },
    ],
  },
  {
    key: "companies",
    group: "home",
    label: "Our Companies",
    singleton: true,
    fields: [
      { key: "heading", label: "Heading", type: "text", required: true },
      { key: "subheading", label: "Sub heading", type: "richtext", rows: 3 },
      {
        key: "cards",
        label: "Company cards",
        type: "repeater",
        itemLabel: "Card",
        fields: [
          { key: "title", label: "Title", type: "text", required: true },
          { key: "description", label: "Description", type: "richtext", rows: 3 },
          { key: "image", label: "Image", type: "image" },
        ],
      },
    ],
  },
  {
    key: "directors",
    group: "home",
    label: "Our Directors",
    singleton: true,
    fields: [
      { key: "heading", label: "Heading", type: "text", required: true },
      {
        key: "cards",
        label: "Director cards",
        type: "repeater",
        itemLabel: "Director",
        itemTitle: "name",
        fields: [
          { key: "quote", label: "Quote", type: "richtext", rows: 6, required: true },
          { key: "image", label: "Image", type: "image" },
          { key: "name", label: "Name", type: "text", required: true },
          { key: "role", label: "Role", type: "text" },
          { key: "signature", label: "Sign image", type: "image" },
        ],
      },
    ],
  },
  {
    key: "reach",
    group: "home",
    label: "Our Reach",
    singleton: true,
    fields: [{ key: "heading", label: "Heading", type: "text", required: true }],
  },
  {
    key: "clients",
    group: "home",
    label: "Clients",
    singular: "Client",
    titleField: "name",
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true, searchable: true },
      { key: "logo", label: "Logo", type: "image", required: true, list: true },
      { key: "website", label: "Website", type: "url" },
      { key: "order", label: "Order", type: "number", default: 0, list: true },
      { key: "active", label: "Active", type: "boolean", default: true, list: true },
    ],
  },
  {
    key: "stats",
    group: "home",
    label: "Stats",
    singular: "Stat",
    titleField: "label",
    fields: [
      { key: "label", label: "Label", type: "text", required: true, list: true, searchable: true },
      { key: "value", label: "Value", type: "number", required: true, list: true },
      { key: "suffix", label: "Suffix", type: "text", help: "e.g. +, %, K", list: true },
      { key: "order", label: "Order", type: "number", default: 0, list: true },
      { key: "active", label: "Active", type: "boolean", default: true, list: true },
    ],
  },
];
