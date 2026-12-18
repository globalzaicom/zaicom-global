import type { MetadataRoute } from "next";
import { caller } from "@/trpc/server";

// Optional: regenerate every hour if your catalog changes often
// export const revalidate = 3600;

type SitemapRoute = {
  slug: string;
  updatedAt?: Date | string | null;
};

type PuckSitemapRoute = {
  path: string;
  updatedAt?: Date | string | null;
};

function getBaseUrl(): string {
  const raw =
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://zaicomglobal.com";

  return raw.replace(/\/+$/, "");
}

function toValidDate(value: Date | string | null | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

async function getCategories(): Promise<SitemapRoute[]> {
  try {
    // Replace with your DB / tRPC server query, e.g.:
    // return await db.select({ slug: categories.slug, updatedAt: categories.updatedAt }).from(categories);
    const response = await caller.public.category.filterCategories({
        limit:50,
        direction:"forward"
    })
    return response.categories
  } catch (error) {
    console.error("Failed to fetch categories for sitemap:", error);
    return [];
  }
}

async function getServices(): Promise<SitemapRoute[]> {
  try {
    // Replace with your DB / tRPC server query (only published/public services)
    const response = await caller.public.service.filterServices({
        limit:100,
        direction:"forward"
    })
   return response.services
  } catch (error) {
    console.error("Failed to fetch services for sitemap:", error);
    return [];
  }
}

async function getPuckPages(): Promise<PuckSitemapRoute[]> {
  try {
    // Replace with your DB / tRPC server query for published CMS pages
    return [];
  } catch (error) {
    console.error("Failed to fetch Puck pages for sitemap:", error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/categories`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/services`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];

  const [categories, services, puckPages] = await Promise.all([
    getCategories(),
    getServices(),
    getPuckPages(),
  ]);

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${baseUrl}/categories/${encodeURIComponent(category.slug)}`,
    lastModified: toValidDate(category.updatedAt, now),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const serviceRoutes: MetadataRoute.Sitemap = services.map((service) => ({
    url: `${baseUrl}/services/${encodeURIComponent(service.slug)}`,
    lastModified: toValidDate(service.updatedAt, now),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const puckRoutes: MetadataRoute.Sitemap = puckPages
    .map((page) => ({
      cleanPath: page.path.replace(/^\/+|\/+$/g, ""),
      updatedAt: page.updatedAt,
    }))
    .filter(
      (page) =>
        page.cleanPath.length > 0 &&
        !page.cleanPath.startsWith("puck") &&
        !page.cleanPath.startsWith("api") &&
        !page.cleanPath.startsWith("auth")
    )
    .map((page) => ({
      url: `${baseUrl}/${page.cleanPath}`,
      lastModified: toValidDate(page.updatedAt, now),
      changeFrequency: "monthly",
      priority: 0.6,
    }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...serviceRoutes,
    ...puckRoutes,
  ];
}