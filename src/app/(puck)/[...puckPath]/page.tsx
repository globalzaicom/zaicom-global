import { cache, Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { Data } from "@puckeditor/core";

import { Client } from "@/app/(puck)/[...puckPath]/client";
import { getPage } from "@/lib/puck/get-page";
import { Spinner } from "@/components/ui/spinner";
import { SITE_NAME } from "@/lib/site";

type PageProps = {
  params: Promise<{
    puckPath: string[];
  }>;
};

type PuckSEOProps = {
  title?: string;
  description?: string;
  ogImage?: string;
  noIndex?: boolean;
};

// Prevent duplicate database queries within the same request
const getCachedPage = cache(async (path: string) => {
  const page = await getPage(path);

  const document = page?.document as Data | undefined;

  if (!page || !document) {
    notFound();
  }

  return document;
});

// Dynamic SEO metadata
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { puckPath } = await params;

  const path = `/${puckPath.join("/")}`;

  const canonicalPath = `/${puckPath
    .map(encodeURIComponent)
    .join("/")}`;

  const document = await getCachedPage(path);

  const seo = document.root?.props as
    | PuckSEOProps
    | undefined;

  const fallbackTitle = puckPath[puckPath.length - 1]
    .replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

  const title = seo?.title?.trim() || fallbackTitle;

  const description =
    seo?.description?.trim() ||
    `Learn more about ${title} in India, including requirements, documents, fees and the application process with ${SITE_NAME}.`;

  const ogImage =
    seo?.ogImage?.trim() || "/images/og-default.png";

  const fullTitle = `${title} | ${SITE_NAME}`;

  return {
    title,

    description,

    // Canonical URL
    alternates: {
      canonical: canonicalPath,
    },

    // Search engine indexing
    robots: {
      index: !seo?.noIndex,
      follow: true,

      googleBot: {
        index: !seo?.noIndex,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },

    // Facebook, WhatsApp and LinkedIn
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url: canonicalPath,

      images: [
        {
          url: ogImage,
          alt: fullTitle,
        },
      ],
    },

    // X (Twitter)
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,

      images: [
        {
          url: ogImage,
          alt: fullTitle,
        },
      ],
    },
  };
}

// Page content
async function PuckPageContent({ params }: PageProps) {
  const { puckPath } = await params;

  const path = `/${puckPath.join("/")}`;

  const document = await getCachedPage(path);

  return <Client data={document} />;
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