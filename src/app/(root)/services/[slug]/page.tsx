import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { ServiceLandingPage } from "@/components/landing/service-landing-page";
import { Spinner } from "@/components/ui/spinner";
import { auth } from "@/lib/auth";
import { hasRole } from "@/lib/helpers/role";
import { prisma } from "@/lib/prisma";
import { pageMetadata, readPageSeo } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { getQueryClient, HydrateClient, trpc } from "@/trpc/server";

type Props = { params: Promise<{ slug: string }> };

// Share the database read between metadata and the rendered page for this request.
const getLanding = cache(async (slug: string) => {
  const key = `services/${slug}`;
  const [record, pages] = await Promise.all([
    prisma.service.findUnique({
      where: { slug },
      include: {
        category: { select: { name: true, slug: true } },
        documentRequirements: true,
      },
    }),
    prisma.page.findMany({
      where: { path: { in: [key, `/${key}`, `${key}/`, `/${key}/`] } },
      select: { document: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);
  if (!record) notFound();

  const { category, documentRequirements, ...service } = record;
  const seo = readPageSeo(pages[0]?.document);
  const noIndex =
    !service.isActive ||
    pages.some((page) => readPageSeo(page.document).noIndex);
  const path = `/services/${encodeURIComponent(service.slug)}`;
  const description =
    seo.description ||
    service.description?.trim() ||
    `Explore ${service.name} in India. Review the application steps and document checklist with ${SITE_NAME}.`;
  return {
    service,
    category,
    documentRequirements,
    seo,
    path,
    description,
    noIndex,
  };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { service, seo, path, description, noIndex } = await getLanding(
    (await params).slug,
  );
  const title = seo.title || service.name;
  return {
    ...pageMetadata(title, description, path, seo.ogImage || undefined),
    ...(noIndex && { robots: { index: false, follow: true } }),
  };
}

async function ServiceDetails({ params }: Props) {
  const [landing, session] = await Promise.all([
    params.then(({ slug }) => getLanding(slug)),
    auth.api.getSession({ headers: await headers() }),
  ]);
  const {
    service,
    category,
    documentRequirements,
    path,
    description,
    noIndex,
  } = landing;
  const roles = session?.user.role;
  const role = hasRole(roles, "admin")
    ? "admin"
    : hasRole(roles, "merchant")
      ? "merchant"
      : "user";
  if (!service.isActive && role !== "admin") notFound();

  // Hydrate only public fields. Pricing stays in the existing role-aware component.
  const client = getQueryClient();
  client.setQueryData(
    trpc.public.service.getServiceBySlug.queryKey(service.slug),
    service,
  );
  client.setQueryData(
    trpc.public.document.getRequiredDocuments.queryKey(service.id),
    documentRequirements,
  );

  const crumbs = [
    { name: "Services", href: "/services" },
    ...(category
      ? [
          {
            name: category.name,
            href: `/categories/${encodeURIComponent(category.slug)}/services`,
          },
        ]
      : []),
    { name: service.name, href: path },
  ];
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: service.name,
        url: SITE_URL + path,
        description: service.description?.trim() || description,
        category: category?.name,
        provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        areaServed: { "@type": "Country", name: "India" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map(({ name, href }, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name,
          item: SITE_URL + href,
        })),
      },
    ],
  };

  return (
    <>
      {!noIndex && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <nav
        aria-label="Breadcrumb"
        className="mx-auto max-w-7xl px-5 py-3 text-sm sm:px-6 lg:px-8"
      >
        <ol className="flex flex-wrap items-center gap-2">
          {crumbs.map(({ name, href }, i) => (
            <li key={href} className="flex items-center gap-2">
              {i > 0 && (
                <span aria-hidden="true" className="text-muted-foreground">
                  /
                </span>
              )}
              {href === path ? (
                <span aria-current="page">{name}</span>
              ) : (
                <Link
                  className="text-muted-foreground hover:underline"
                  href={href}
                >
                  {name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <HydrateClient>
        <ServiceLandingPage slug={service.slug} role={role} />
      </HydrateClient>
    </>
  );
}

export default function Page({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-64 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <ServiceDetails params={params} />
    </Suspense>
  );
}
