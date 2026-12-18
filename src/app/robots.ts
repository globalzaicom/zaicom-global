import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",

        allow: "/",

        disallow: [
          // API
          "/api/",

          // Authentication
          "/auth/",

          // Puck editor
          "/puck/",

          // Orders
          "/orders$",
          "/orders/",

          // Settings
          "/settings$",
          "/settings/",

          // User management
          "/users$",
          "/users/",

          // Category management
          "/categories/add$",
          "/categories/*/services/add$",

          // Service management
          "/services/add$",
          "/services/*/order$",
          "/services/*/settings$",
        ],
      },
    ],

    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}