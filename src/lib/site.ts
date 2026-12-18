export const SITE_URL = (
  process.env.SITE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://www.zaicomglobal.com"
).replace(/\/+$/, "");

export const SITE_NAME = "Zaicom Global";