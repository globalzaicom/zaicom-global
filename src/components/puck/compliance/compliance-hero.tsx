"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import type { ComponentConfig } from "@puckeditor/core";
import { AlertCircle, ArrowRight, Sparkles } from "lucide-react";

import { useTRPC } from "@/trpc/client";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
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
  isEditorPreview?: boolean;
}

export function ComplianceHero({
  slug = "",
  badgeText = "BUSINESS COMPLIANCE MADE EASY",
  showStatusBadge = false,
  headline = "Complete Business Care,",
  highlightedHeadline = "All Under One Roof.",
  subheadline = "Manage your GST, TDS, accounting and business compliance with reliable professional support.",
  showPrimaryCta = true,
  primaryCtaLabel = "Explore Services",
  primaryCtaHref,
  showSecondaryCta = true,
  secondaryCtaLabel = "Request a Call",
  secondaryCtaHref = "/contact",
  imageSrc = "/images/hero-consultant.png",
  imageAlt = "Business compliance specialist working on laptop",
  showImage = true,
  isEditorPreview = false,
}: ComplianceHeroProps) {
  const trpc = useTRPC();
  const cleanSlug = slug.trim();
  const hasSlug = cleanSlug.length > 0;

  const { data, isLoading, isError, refetch } = useQuery({
    ...trpc.public.service.getServiceBySlug.queryOptions(cleanSlug),
    enabled: hasSlug,
  });

  const service = hasSlug ? (data as ServiceBySlugPayload | null | undefined) : null;

  const resolvedHeadline = service?.name || headline;
  const resolvedHighlightedHeadline = service ? "" : highlightedHeadline;
  const resolvedSubheadline = service?.description ?? subheadline;

  const resolvedPrimaryHref =
    primaryCtaHref?.trim() ||
    (service?.slug ? `/services/${service.slug}/checkout` : "/services");

  const resolvedSecondaryHref = secondaryCtaHref?.trim() || "/contact";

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

  return (
    <section className="relative overflow-hidden bg-background pt-10 pb-8 md:pt-14 md:pb-12">
      {/* Subtle Top-Left Primary Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
        {/* Left Copy */}
        <div className={cn("space-y-5 z-10", showImage ? "lg:col-span-6" : "lg:col-span-10")}>
          <div className="flex flex-wrap items-center gap-2">
            {badgeText && (
              <Badge
                variant="secondary"
                className="rounded-md bg-primary/10 text-primary hover:bg-primary/10 font-semibold text-[11px] tracking-wider uppercase px-3 py-1"
              >
                {badgeText}
              </Badge>
            )}

            {showStatusBadge && service && (
              <Badge
                variant={service.isActive ? "default" : "outline"}
                className="gap-1 rounded-md text-[11px]"
              >
                <Sparkles className="h-3 w-3" />
                <span>{service.isActive ? "Active Service" : "Inactive"}</span>
              </Badge>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.15]">
            {resolvedHeadline}
            {resolvedHighlightedHeadline && (
              <>
                {" "}
                <span className="block text-primary">{resolvedHighlightedHeadline}</span>
              </>
            )}
          </h1>

          <p className="text-muted-foreground text-sm sm:text-base max-w-lg leading-relaxed">
            {resolvedSubheadline}
          </p>

          {hasVisibleCta && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {showPrimaryCta &&
                primaryCtaLabel &&
                (isEditorPreview || isPrimaryDisabled ? (
                  <Button
                    type="button"
                    disabled={isPrimaryDisabled}
                    className="rounded-full px-6 h-10 font-semibold text-sm shadow-xs gap-2"
                  >
                    <span>{primaryCtaLabel}</span>
                    {service && <ArrowRight className="h-4 w-4" />}
                  </Button>
                ) : (
                  <Link
                    href={resolvedPrimaryHref}
                    className={cn(
                      buttonVariants({ variant: "default" }),
                      "rounded-full px-6 h-10 font-semibold text-sm shadow-xs gap-2"
                    )}
                  >
                    <span>{primaryCtaLabel}</span>
                    {service && <ArrowRight className="h-4 w-4" />}
                  </Link>
                ))}

              {showSecondaryCta &&
                secondaryCtaLabel &&
                (isEditorPreview ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full px-6 h-10 font-semibold text-sm text-foreground dark:text-white"
                  >
                    {secondaryCtaLabel}
                  </Button>
                ) : (
                  <Link
                    href={resolvedSecondaryHref}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "rounded-full px-6 h-10 font-semibold text-sm text-foreground dark:text-white"
                    )}
                  >
                    {secondaryCtaLabel}
                  </Link>
                ))}
            </div>
          )}
        </div>

        {/* Right Visual / Hero Cutout + Primary Wave Backdrop */}
        {showImage && (
          <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[540px] h-[260px] sm:h-[320px] lg:h-[340px] flex items-end justify-center">
              {/* Soft Curved Primary Backdrop Shape */}
              <div
                aria-hidden="true"
                className="absolute bottom-0 right-0 w-[92%] h-[78%] rounded-tl-[120px] sm:rounded-tl-[160px] rounded-tr-[32px] sm:rounded-tr-[40px] bg-gradient-to-tr from-primary/35 via-primary/25 to-primary/10"
              />
              {imageSrc && (
                <Image
                  src={imageSrc}
                  alt={imageAlt || "Hero visual"}
                  className="relative z-10 h-[270px] sm:h-[330px] lg:h-[350px] w-auto object-contain object-bottom select-none"
                  width={350}
                  height={310}
                  priority
                />
              )}
            </div>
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
      label: "Highlighted Headline (second line)",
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
      label: "Secondary Button Link",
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
  },
  defaultProps: {
    slug: "",
    badgeText: "BUSINESS COMPLIANCE MADE EASY",
    showStatusBadge: false,
    headline: "Complete Business Care,",
    highlightedHeadline: "All Under One Roof.",
    subheadline:
      "Manage your GST, TDS, accounting and business compliance with reliable professional support.",
    showPrimaryCta: true,
    primaryCtaLabel: "Explore Services",
    primaryCtaHref: "/services",
    showSecondaryCta: true,
    secondaryCtaLabel: "Request a Call",
    secondaryCtaHref: "/contact",
    showImage: true,
    imageSrc: "/images/hero-consultant.png",
    imageAlt: "Business compliance specialist working on laptop",
  },
  render: ({ puck, ...props }) => (
    <ComplianceHero {...props} isEditorPreview={puck.isEditing} />
  ),
};