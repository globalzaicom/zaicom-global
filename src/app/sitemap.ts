import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";

import { prisma } from "@/lib/prisma";
import { readPageSeo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

type SitemapEntry = MetadataRoute.Sitemap[number];

// Routes that should never appear in the sitemap
const PRIVATE_ROUTES = new Set([
  "api",
  "auth",
  "orders",
  "settings",
  "users",
  "puck",
  "admin",
  "dashboard",
  "checkout",
  "payment",
]);

// Internal route segments
const PRIVATE_SEGMENTS = new Set([
  "add",
  "edit",
  "order",
  "settings",
]);

// Remove leading and trailing slashes
function normalizePath(path: string): string {
  return path.trim().replace(/^\/+|\/+$/g, "");
}

// Validate public paths
function isPublicPath(path: string): boolean {
  if (!path || /[?#\\]/.test(path)) {
    return false;
  }

  const segments = path.split("/");

  if (PRIVATE_ROUTES.has(segments[0])) {
    return false;
  }

  return !segments.some(
    (segment) =>
      !segment ||
      segment === "." ||
      segment === ".." ||
      PRIVATE_SEGMENTS.has(segment),
  );
}

// Fetch and generate cached sitemap
async function getSitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";

  cacheLife("hours");
  cacheTag("sitemap");

  // Fetch all required data in parallel
  const [categories, services, pages] = await Promise.all([
    prisma.category.findMany({
      select: {
        slug: true,
        updatedAt: true,
      },
      orderBy: {
        slug: "asc",
      },
    }),

    prisma.service.findMany({
      where: {
        isActive: true,
      },
      select: {
        slug: true,
        updatedAt: true,
      },
      orderBy: {
        slug: "asc",
      },
    }),

    prisma.page.findMany({
      select: {
        path: true,
        document: true,
        updatedAt: true,
      },
      orderBy: {
        path: "asc",
      },
    }),
  ]);

  // Prevent duplicate URLs
  const routes = new Map<string, SitemapEntry>();

  // Active services lookup
  const activeServices = new Map(
    services.map((service) => [
      service.slug,
      service.updatedAt,
    ]),
  );

  // Add unique routes and retain the latest modification date
  function addRoute(path: string, lastModified?: Date): void {
    const url = `${SITE_URL}${path}`;

    const existing = routes.get(url);

    if (
      !existing ||
      (lastModified &&
        (!existing.lastModified ||
          lastModified > new Date(existing.lastModified)))
    ) {
      routes.set(url, {
        url,
        ...(lastModified && { lastModified }),
      });
    }
  }

  // ----------------------------------------
  // Static public routes
  // ----------------------------------------

  addRoute("/");
  addRoute("/categories");
  addRoute("/services");

  // ----------------------------------------
  // Category service listing pages
  // ----------------------------------------

  for (const category of categories) {
    const slug = encodeURIComponent(category.slug);

    addRoute(
      `/categories/${slug}/services`,
      category.updatedAt,
    );
  }

  // ----------------------------------------
  // Dynamic Puck CMS pages
  // ----------------------------------------

  for (const page of pages) {
    const path = normalizePath(page.path);

    if (!isPublicPath(path) || readPageSeo(page.document).noIndex) {
      continue;
    }

    const segments = path.split("/");

    // Service landing pages
    if (segments[0] === "services") {
      if (segments.length !== 2) {
        continue;
      }

      const slug = segments[1];

      const serviceUpdatedAt = activeServices.get(slug);

      // Skip inactive or deleted services
      if (!serviceUpdatedAt) {
        continue;
      }

      // Use the latest modification date
      // from Service and Puck Page
      const lastModified = new Date(
        Math.max(
          serviceUpdatedAt.getTime(),
          page.updatedAt.getTime(),
        ),
      );

      addRoute(
        `/services/${encodeURIComponent(slug)}`,
        lastModified,
      );

      continue;
    }

    // Other public Puck pages
    addRoute(`/${path}`, page.updatedAt);
  }

  return Array.from(routes.values());
}

// Next.js sitemap entry point
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return getSitemap();
}