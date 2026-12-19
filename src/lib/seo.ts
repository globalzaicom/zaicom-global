import type { Metadata } from "next";
import { SITE_NAME } from "./site";

export function pageMetadata(
  title: string,
  description: string,
  path: string,
  image = "/images/og-default.png",
): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url: path,
      images: [{ url: image, alt: fullTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image],
    },
  };
}

export function readPageSeo(document: unknown) {
  const props = (document as { root?: { props?: Record<string, unknown> } } | null)
    ?.root?.props;
  const field = (value: unknown) => typeof value === "string" ? value.trim() : "";
  return {
    title: field(props?.title),
    description: field(props?.description),
    ogImage: field(props?.ogImage),
    noIndex: props?.noIndex === true || props?.noIndex === "true",
  };
}
