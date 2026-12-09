import dotenv from "dotenv";

dotenv.config({ quiet: true });

const required = ["MONGODB_URI", "JWT_SECRET"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key} (see .env.example)`);
    process.exit(1);
  }
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  isProd: process.env.NODE_ENV === "production",
  corsOrigins: (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  bunny: {
    zone: process.env.BUNNY_STORAGE_ZONE || "",
    apiKey: process.env.BUNNY_STORAGE_API_KEY || "",
    region: process.env.BUNNY_STORAGE_REGION || "",
    cdnUrl: (process.env.BUNNY_CDN_URL || "").replace(/\/+$/, ""),
  },
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 50,
};
