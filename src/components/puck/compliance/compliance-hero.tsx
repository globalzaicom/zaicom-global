"use client";

import { phone } from "@/components/landing/brand";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import type { ComponentConfig } from "@puckeditor/core";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Phone,
  FileCheck2,
} from "lucide-react";

import { useTRPC } from "@/trpc/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export type ServiceBySlugPayload = {
  id: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  name: string;
  description: string | null;
  categoryId: string | null;
  slug: string;
  isActive: boolean;
};

export interface ComplianceHeroProps {
  /** Optional: when set, overrides headline/subheadline with live service data */
  slug?: string;
  badgeText?: string;
  showStatusBadge?: boolean;
  headline?: string;
  highlightedHeadline?: string;
  subheadline?: string;
  showPrimaryCta?: boolean;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  showSecondaryCta?: boolean;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  imageSrc?: string;
  imageAlt?: string;
  showImage?: boolean;
  showSupportCard?: boolean;
  supportTitle?: string;
  supportDetail?: string;
  isEditorPreview?: boolean;
}

const defaults = {
  slug: "",
  badgeText: "Business services in India",
  showStatusBadge: false,
  headline: "GST, Income Tax and",
  highlightedHeadline: "Company Registration in India",
  subheadline:
    "Starting a company or filing your next return? Get help with the paperwork, from your first document to final submission.",
  showPrimaryCta: true,
  primaryCtaLabel: "Explore services",
  primaryCtaHref: "",
  showSecondaryCta: true,
  secondaryCtaLabel: "Call us",
  secondaryCtaHref: "",
  showImage: true,
  imageSrc: "/images/hero-consultant.png",
  imageAlt: "",
  showSupportCard: true,
  supportTitle: "Filing support",
  supportDetail: "Document review",
} satisfies ComplianceHeroProps;

export function ComplianceHero({
  slug = defaults.slug,
  badgeText = defaults.badgeText,
  showStatusBadge = defaults.showStatusBadge,
  headline = defaults.headline,
  highlightedHeadline = defaults.highlightedHeadline,
  subheadline = defaults.subheadline,
  showPrimaryCta = defaults.showPrimaryCta,
  primaryCtaLabel = defaults.primaryCtaLabel,
  primaryCtaHref = defaults.primaryCtaHref,
  showSecondaryCta = defaults.showSecondaryCta,
  secondaryCtaLabel = defaults.secondaryCtaLabel,
  secondaryCtaHref = defaults.secondaryCtaHref,
  showImage = defaults.showImage,
  imageSrc = defaults.imageSrc,
  imageAlt = defaults.imageAlt,
  showSupportCard = defaults.showSupportCard,
  supportTitle = defaults.supportTitle,
  supportDetail = defaults.supportDetail,
  isEditorPreview = false,
}: ComplianceHeroProps) {
  const trpc = useTRPC();
  const cleanSlug = slug.trim();
  const hasSlug = cleanSlug.length > 0;

  const { data, isLoading, isError, refetch } = useQuery({
    ...trpc.public.service.getServiceBySlug.queryOptions(cleanSlug),
    enabled: hasSlug,
  });

  const service = hasSlug
    ? (data as ServiceBySlugPayload | null | undefined)
    : null;

  const resolvedHeadline = service?.name || headline;
  const resolvedHighlightedHeadline = service ? "" : highlightedHeadline;
  const resolvedSubheadline = service?.description ?? subheadline;

  const resolvedPrimaryHref =
    primaryCtaHref?.trim() ||
    (service?.slug ? `/services/${service.slug}/order` : "/services");

  const resolvedSecondaryHref = secondaryCtaHref?.trim() || phone.href;

  const hasVisibleCta =
    (showPrimaryCta && Boolean(primaryCtaLabel)) ||
    (showSecondaryCta && Boolean(secondaryCtaLabel));

  if (hasSlug && isLoading) {
    return (
      <section className="relative overflow-hidden bg-background pt-10 pb-8 md:pt-14 md:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
          <div className="lg:col-span-6 animate-pulse space-y-5">
            <div className="h-6 w-52 rounded-md bg-muted" />
            <div className="h-12 w-full max-w-md rounded-lg bg-muted" />
            <div className="h-12 w-3/4 max-w-sm rounded-lg bg-muted" />
            <div className="h-5 w-full max-w-lg rounded bg-muted/80" />
            <div className="flex gap-3 pt-1">
              <div className="h-10 w-36 rounded-full bg-muted" />
              <div className="h-10 w-36 rounded-full bg-muted/70" />
            </div>
          </div>
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="h-[260px] sm:h-[320px] lg:h-[340px] w-full max-w-[540px] animate-pulse rounded-tl-[120px] sm:rounded-tl-[160px] rounded-tr-[32px] sm:rounded-tr-[40px] bg-muted/60" />
          </div>
        </div>
      </section>
    );
  }

  if (hasSlug && isError) {
    return (
      <section className="border-y border-destructive/30 bg-destructive/5 w-full px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-lg font-semibold text-foreground">
            Failed to load service details
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Could not fetch service details for slug &ldquo;{cleanSlug}&rdquo;.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            className="mt-4 rounded-full"
          >
            Try again
          </Button>
        </div>
      </section>
    );
  }

  if (hasSlug && !service) {
    return (
      <section className="border-y border-border bg-muted/20 w-full px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-lg font-semibold text-foreground">
            Service not found
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            No service matched slug &ldquo;{cleanSlug}&rdquo;.
          </p>
        </div>
      </section>
    );
  }

  const isPrimaryDisabled = Boolean(service && !service.isActive);

  const withImage = showImage && Boolean(imageSrc.trim());
  const primaryClass =
    "inline-flex min-h-12 items-center gap-3 rounded-lg bg-[#007a55] px-5 text-white transition-colors hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50";
  const primaryContent = (
    <>
      {primaryCtaLabel}
      <ArrowRight size={17} aria-hidden />
    </>
  );

  return (
    <section className="overflow-hidden bg-[#f4f9f6] text-[#102f29] dark:bg-[#0b241f] dark:text-white">
      <div
        className={cn(
          "mx-auto grid max-w-7xl items-center gap-8 px-4 pt-12 sm:px-6 md:pt-0 lg:px-8",
          withImage ? "md:grid-cols-2" : "pb-12 md:pb-0",
        )}
      >
        <div className="relative z-10 min-w-0 md:py-16 lg:py-20">
          {(badgeText || (showStatusBadge && service)) && (
            <div className="flex flex-wrap items-center gap-3">
              {badgeText && (
                <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-800 dark:text-emerald-300">
                  <span className="h-0.5 w-8 bg-current" />
                  {badgeText}
                </p>
              )}
              {showStatusBadge && service && (
                <Badge variant={service.isActive ? "default" : "outline"}>
                  {service.isActive ? "Active Service" : "Inactive"}
                </Badge>
              )}
            </div>
          )}
          <h1 className="mt-5 text-[clamp(2.4rem,4.6vw,4.2rem)] font-semibold leading-[1.06] tracking-[-0.055em]">
            {resolvedHeadline}
            {resolvedHighlightedHeadline && (
              <>
                {" "}
                <span className="text-[#007a55] dark:text-emerald-300">
                  {resolvedHighlightedHeadline}
                </span>
              </>
            )}
          </h1>
          {resolvedSubheadline && (
            <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600 lg:text-lg dark:text-emerald-50/80">
              {resolvedSubheadline}
            </p>
          )}
          {hasVisibleCta && (
            <div className="mt-8 flex flex-wrap gap-3 text-sm font-semibold">
              {showPrimaryCta &&
                primaryCtaLabel &&
                (isEditorPreview || isPrimaryDisabled ? (
                  <button
                    type="button"
                    disabled={isPrimaryDisabled}
                    className={primaryClass}
                  >
                    {primaryContent}
                  </button>
                ) : (
                  <Link href={resolvedPrimaryHref} className={primaryClass}>
                    {primaryContent}
                  </Link>
                ))}
              {showSecondaryCta && secondaryCtaLabel && (
                <a
                  href={isEditorPreview ? undefined : resolvedSecondaryHref}
                  className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-emerald-900/20 bg-white px-5 text-emerald-950 hover:border-emerald-700"
                >
                  <Phone size={16} aria-hidden />
                  {secondaryCtaLabel}
                </a>
              )}
            </div>
          )}
        </div>
        {withImage && (
          <div className="relative isolate mx-auto aspect-[1.32] w-full max-w-[540px] self-end md:aspect-[1.04]">
            <div
              aria-hidden
              className="absolute inset-x-[4%] bottom-0 aspect-square translate-y-[26%] md:translate-y-[13%] rounded-full bg-[#c4ebd9] ring-1 ring-emerald-700/20 outline outline-offset-[14px] outline-emerald-700/15 dark:bg-emerald-900"
            />
            <Image
              src={imageSrc.trim()}
              alt={imageAlt}
              width={2496}
              height={1664}
              sizes="(min-width: 1200px) 780px, (min-width: 768px) 66vw, 112vw"
              preload={!isEditorPreview}
              className="absolute bottom-0 left-1/2 w-[115%] max-w-none -translate-x-1/2 md:w-[142%]"
            />
            {showSupportCard && (supportTitle || supportDetail) && (
              <div className="absolute bottom-[13%] left-0 flex items-center gap-3 max-sm:scale-[0.8] origin-left rounded-xl bg-white p-3 text-sm text-emerald-950 shadow-[0_12px_36px_#092e2326] lg:p-4">
                <FileCheck2
                  aria-hidden
                  className="size-10 rounded-lg bg-emerald-100 p-2 text-emerald-800"
                />
                <div>
                  {supportTitle && <p className="font-bold">{supportTitle}</p>}
                  {supportDetail && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-emerald-800">
                      <Check size={14} aria-hidden />
                      {supportDetail}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export const ComplianceHeroBlock: ComponentConfig<ComplianceHeroProps> = {
  label: "Compliance Hero",
  fields: {
    slug: {
      type: "text",
      label: "Service Slug (optional – overrides copy)",
    },
    badgeText: {
      type: "text",
      label: "Badge Text",
    },
    showStatusBadge: {
      type: "radio",
      label: "Active Status Badge (when slug is set)",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    headline: {
      type: "text",
      label: "Headline",
    },
    highlightedHeadline: {
      type: "text",
      label: "Highlighted Headline",
    },
    subheadline: {
      type: "textarea",
      label: "Subheadline",
    },
    showPrimaryCta: {
      type: "radio",
      label: "Primary Button",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    primaryCtaLabel: {
      type: "text",
      label: "Primary Button Text",
    },
    primaryCtaHref: {
      type: "text",
      label: "Primary Button Link (optional)",
    },
    showSecondaryCta: {
      type: "radio",
      label: "Secondary Button",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    secondaryCtaLabel: {
      type: "text",
      label: "Secondary Button Text",
    },
    secondaryCtaHref: {
      type: "text",
      label: "Secondary Button Link (blank uses brand phone)",
    },
    showImage: {
      type: "radio",
      label: "Hero Image",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    imageSrc: {
      type: "text",
      label: "Image URL / Path",
    },
    imageAlt: {
      type: "text",
      label: "Image Alt Text",
    },
    showSupportCard: {
      type: "radio",
      label: "Support card",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    supportTitle: { type: "text", label: "Support card title" },
    supportDetail: { type: "text", label: "Support card detail" },
  },
  defaultProps: defaults,
  render: ({ puck, ...props }) => (
    <ComplianceHero {...props} isEditorPreview={puck.isEditing} />
  ),
};
