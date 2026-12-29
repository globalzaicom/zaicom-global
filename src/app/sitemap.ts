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

  // A CMS document is optional for a service. An explicit opt-out still wins.
  const excluded = new Set(
    pages.filter(page => readPageSeo(page.document).noIndex)
      .map(page => normalizePath(page.path)),
  );
  const activeServices = new Set(services.map(service => service.slug));

  // Add unique routes and retain the latest modification date
  function addRoute(path: string, lastModified?: Date): void {
    if (excluded.has(normalizePath(path))) return;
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

  // Service records have their own route even without a CMS page.
  for (const service of services) {
    const path = `services/${service.slug}`;
    if (service.slug && service.slug !== "add" && !service.slug.includes("/") &&
        isPublicPath(path) && !excluded.has(path)) {
      addRoute(`/services/${encodeURIComponent(service.slug)}`, service.updatedAt);
    }
  }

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

      if (activeServices.has(slug) && !excluded.has(path)) {
        addRoute(`/services/${encodeURIComponent(slug)}`, page.updatedAt);
      }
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
