import { cache, Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { Data } from "@puckeditor/core";

import { Client } from "@/app/(puck)/[...puckPath]/client";
import { getPage } from "@/lib/puck/get-page";
import { Spinner } from "@/components/ui/spinner";
import { JsonLd } from "@/components/json-ld";
import { getQueryClient, HydrateClient, trpc } from "@/trpc/server";
import { pageMetadata, readPageSeo } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type PageProps = {
  params: Promise<{
    puckPath: string[];
  }>;
};

const getLanding = cache(async (path: string) => {
  const slug = /^\/services\/([^/]+)$/.exec(path)?.[1];
  const [page, service] = await Promise.all([
    getPage(path),
    slug ? getQueryClient().query(
      trpc.public.service.getServiceBySlug.queryOptions(slug),
    ) : null,
  ]);
  if (!page?.document || (slug && !service?.isActive)) notFound();

  const document = page.document as Data;
  const seo = readPageSeo(document);
  const fallback = path.split("/").at(-1)!.replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
  const title = seo.title || service?.name || fallback;
  const description = seo.description || service?.description?.trim() ||
    (service
      ? `Explore ${service.name} in India and request assistance from ${SITE_NAME}.`
      : `Learn more about ${title} at ${SITE_NAME}.`);
  return { document, service, seo, title, description };
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { puckPath } = await params;
  const { seo, title, description } = await getLanding(`/${puckPath.join("/")}`);
  const canonical = `/${puckPath.map(encodeURIComponent).join("/")}`;
  return {
    ...pageMetadata(title, description, canonical, seo.ogImage || undefined),
    ...(seo.noIndex && { robots: { index: false, follow: true } }),
  };
}

async function PuckPageContent({ params }: PageProps) {
  const { puckPath } = await params;
  const { document, service, description } = await getLanding(`/${puckPath.join("/")}`);
  if (!service) return <Client data={document} />;

  return (
    <HydrateClient>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "Service",
        name: service.name,
        description,
        url: `${SITE_URL}/services/${encodeURIComponent(service.slug)}`,
        provider: {
          "@type": "Organization",
          "@id": `${SITE_URL}/#organization`,
          name: SITE_NAME,
          url: `${SITE_URL}/`,
        },
      }} />
      <Client data={document} />
    </HydrateClient>
  );
}

// Loading state
function PageLoading() {
  return (
    <div className="flex items-center justify-center p-6">
      <Spinner />
    </div>
  );
}

// Page entry point
export default function Page({ params }: PageProps) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PuckPageContent params={params} />
    </Suspense>
  );
}