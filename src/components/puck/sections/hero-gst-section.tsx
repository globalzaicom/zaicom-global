"use client";

import Image from "next/image";
import Link from "next/link";
import type { ComponentConfig } from "@puckeditor/core";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  FileCheck2,
} from "lucide-react";

export type HeroGstProps = {
  badgeText: string;
  headline: string;
  highlightedText: string;
  subheadline: string;
  primaryCtaText: string;
  primaryCtaHref: string;
  secondaryCtaText: string;
  secondaryCtaHref: string;
  imageUrl: string;
  imageAlt: string;
  floatingCardTitle: string;
  floatingCardSubtitle: string;
  trustItem1: string;
  trustItem2: string;
  trustItem3: string;
};

export const HeroGst: ComponentConfig<HeroGstProps> = {
  label: "GST Hero Section",
  fields: {
    badgeText: {
      type: "text",
      label: "Top Badge Text",
    },
    headline: {
      type: "text",
      label: "Main Headline",
    },
    highlightedText: {
      type: "text",
      label: "Highlighted Headline Phrase",
    },
    subheadline: {
      type: "textarea",
      label: "Subheadline",
    },
    primaryCtaText: {
      type: "text",
      label: "Primary Button Text",
    },
    primaryCtaHref: {
      type: "text",
      label: "Primary Button Link",
    },
    secondaryCtaText: {
      type: "text",
      label: "Secondary Button Text",
    },
    secondaryCtaHref: {
      type: "text",
      label: "Secondary Button Link",
    },
    imageUrl: {
      type: "text",
      label: "Hero Image Path / URL",
    },
    imageAlt: {
      type: "text",
      label: "Image Alt Text",
    },
    floatingCardTitle: {
      type: "text",
      label: "Floating Badge Title",
    },
    floatingCardSubtitle: {
      type: "text",
      label: "Floating Badge Subtitle",
    },
    trustItem1: {
      type: "text",
      label: "Trust Bullet 1",
    },
    trustItem2: {
      type: "text",
      label: "Trust Bullet 2",
    },
    trustItem3: {
      type: "text",
      label: "Trust Bullet 3",
    },
  },
  defaultProps: {
    badgeText: "100% Online & CA-Assisted Filing",
    headline: "Hassle-Free GST Registration &",
    highlightedText: "Monthly Compliance",
    subheadline:
      "Get your GSTIN approved in 3–5 working days. From document verification to GSTR-1 & GSTR-3B filing, our tax experts handle everything accurately so you can focus on growing your business.",
    primaryCtaText: "Start GST Registration",
    primaryCtaHref: "#register",
    secondaryCtaText: "Talk to a Tax Expert",
    secondaryCtaHref: "#consult",
    imageUrl: "/images/img-gst-registration.webp",
    imageAlt: "Tax professional reviewing GST return documents and portal dashboard",
    floatingCardTitle: "GSTIN & Returns Verified",
    floatingCardSubtitle: "Zero-error GSTR-1 & 3B filing",
    trustItem1: "ARN Generated in 24 Hrs",
    trustItem2: "Dedicated CA Support",
    trustItem3: "10,000+ Businesses Registered",
  },
  render: ({
    badgeText,
    headline,
    highlightedText,
    subheadline,
    primaryCtaText,
    primaryCtaHref,
    secondaryCtaText,
    secondaryCtaHref,
    imageUrl,
    imageAlt,
    floatingCardTitle,
    floatingCardSubtitle,
    trustItem1,
    trustItem2,
    trustItem3,
  }) => {
    const trustItems = [trustItem1, trustItem2, trustItem3].filter(Boolean);

    return (
      <section className="relative w-full overflow-hidden bg-background py-16 sm:py-24 lg:py-28">
        {/* Subtle decorative background glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-40 right-0 h-[500px] w-[500px] rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute bottom-0 left-0 h-[400px] w-[400px] rounded-full bg-emerald-500/10 blur-3xl" />
        </div>

        {/* Full-width fluid container */}
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16">
          <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Copy & CTAs */}
            <div className="flex w-full flex-col items-start text-left lg:col-span-6">
              {badgeText && (
                <Badge
                  variant="secondary"
                  className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/15"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{badgeText}</span>
                </Badge>
              )}

              <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.15] xl:text-6xl">
                {headline}{" "}
                <span className="bg-gradient-to-r from-primary to-emerald-600 bg-clip-text text-transparent">
                  {highlightedText}
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {subheadline}
              </p>

              {/* Action Buttons */}
              <div className="mt-8 flex w-full flex-col gap-3.5 sm:w-auto sm:flex-row sm:items-center">
                {primaryCtaText && (
                  <Button
                    size="lg"
                    className="h-12 w-full rounded-xl px-7 text-base font-semibold shadow-lg shadow-primary/20 transition-all hover:shadow-xl hover:shadow-primary/25 sm:w-auto"
                  >
                    <Link href={primaryCtaHref || "#"}>{primaryCtaText}</Link>
                  </Button>
                )}

                {secondaryCtaText && (
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-12 w-full rounded-xl px-7 text-base font-semibold sm:w-auto"
                  >
                    <Link href={secondaryCtaHref || "#"}>
                      {secondaryCtaText}
                    </Link>
                  </Button>
                )}
              </div>

              {/* Trust Indicators */}
              {trustItems.length > 0 && (
                <div className="mt-10 flex w-full flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-6 text-sm text-muted-foreground">
                  {trustItems.map((item, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="font-medium text-foreground/80">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Visual Showcase */}
            <div className="relative w-full lg:col-span-6">
              {/* Decorative Frame */}
              <div className="relative w-full">
                <div className="w-full overflow-hidden rounded-2xl border border-border/80 bg-card p-2 shadow-2xl">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted">
                    <Image
                      src={imageUrl || "/images/img-gst-registration.webp"}
                      alt={imageAlt || "GST Registration and Filing"}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover object-center transition-transform duration-500 hover:scale-[1.02]"
                    />
                    {/* Subtle gradient vignette at bottom for depth */}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
                  </div>
                </div>

                {/* Floating Status Card (Bottom-Left) */}
                {(floatingCardTitle || floatingCardSubtitle) && (
                  <div className="mt-4 flex items-center gap-3.5 rounded-xl border border-border bg-card/95 p-4 shadow-xl backdrop-blur-md sm:absolute sm:-bottom-6 sm:-left-6 sm:mt-0 sm:max-w-xs">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600">
                      <FileCheck2 className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {floatingCardTitle}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {floatingCardSubtitle}
                      </p>
                    </div>
                  </div>
                )}

                {/* Floating Compliance Pill (Top-Right) */}
                <div className="hidden items-center gap-2 rounded-full border border-border bg-card/95 px-4 py-2 text-xs font-semibold text-foreground shadow-lg backdrop-blur-md sm:absolute sm:-top-4 sm:right-6 sm:flex">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span>GST Portal Compliant</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  },
};