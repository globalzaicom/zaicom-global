"use client";

import Image from "next/image";
import Link from "next/link";
import type { ComponentConfig } from "@puckeditor/core";
import {  CheckCircle2, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export interface AboutHighlight {
  text: string;
}

export interface AboutStat {
  value: string;
  label: string;
}

export interface AboutSectionProps {
  badgeText: string;
  heading: string;
  description: string;
  secondaryDescription?: string;
  imageUrl: string;
  imageAlt: string;
  floatingCardTitle: string;
  floatingCardSubtitle: string;
  highlights: AboutHighlight[];
  stats: AboutStat[];
  primaryCtaText: string;
  primaryCtaHref: string;
  secondaryCtaText?: string;
  secondaryCtaHref?: string;
  imagePosition: "left" | "right";
}

export function AboutSection({
  badgeText,
  heading,
  description,
  secondaryDescription,
  imageUrl,
  imageAlt,
  floatingCardTitle,
  floatingCardSubtitle,
  highlights = [],
  stats = [],
  primaryCtaText,
  primaryCtaHref,
  secondaryCtaText,
  secondaryCtaHref,
  imagePosition = "left",
}: AboutSectionProps) {
  const isImageRight = imagePosition === "right";

  return (
    <section className="relative w-full overflow-hidden bg-background py-20 lg:py-28">
      {/* Subtle decorative background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80"
      >
        <div className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-primary/15 to-secondary/20 opacity-40 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]" />
      </div>

      <div className="w-full px-4 sm:px-8 lg:px-16 xl:px-24">
        <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Image Column */}
          <div
            className={`relative w-full lg:col-span-6 ${
              isImageRight ? "lg:order-2" : "lg:order-1"
            }`}
          >
            <div className="relative w-full overflow-hidden rounded-2xl border border-border/60 bg-muted shadow-2xl">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src={imageUrl}
                  alt={imageAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-500 hover:scale-[1.02]"
                  priority
                />
              </div>
              {/* Subtle inner vignette */}
              <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/10 dark:ring-white/10" />
            </div>

            {/* Floating Trust / Verification Card */}
            {floatingCardTitle && (
              <Card className="mt-4 w-full border-border/80 bg-card/95 shadow-lg backdrop-blur-md sm:absolute sm:-bottom-6 sm:right-6 sm:mt-0 sm:w-auto sm:max-w-xs">
                <CardContent className="flex items-center gap-3.5 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold leading-tight text-foreground">
                      {floatingCardTitle}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {floatingCardSubtitle}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Content Column */}
          <div
            className={`flex w-full flex-col space-y-6 lg:col-span-6 ${
              isImageRight ? "lg:order-1" : "lg:order-2"
            }`}
          >
            {badgeText && (
              <div>
                <Badge
                  variant="secondary"
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium tracking-wide"
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  {badgeText}
                </Badge>
              </div>
            )}

            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
              {heading}
            </h2>

            <div className="space-y-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              <p>{description}</p>
              {secondaryDescription && <p>{secondaryDescription}</p>}
            </div>

            {/* Key Value Highlights */}
            {highlights.length > 0 && (
              <ul className="grid w-full grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                {highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm font-medium text-foreground"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            )}

            {/* CTA Buttons */}
            <div className="flex w-full flex-wrap items-center gap-3 pt-2">
              {primaryCtaText && (
                <Button  size="lg" className="gap-2 rounded-lg shadow-sm">
                  <Link href={primaryCtaHref || "#"}>
                    {primaryCtaText}
                    
                  </Link>
                </Button>
              )}

              {secondaryCtaText && (
                <Button
                  variant="outline"
                  size="lg"
                  className="rounded-lg"
                >
                  <Link href={secondaryCtaHref || "#"}>{secondaryCtaText}</Link>
                </Button>
              )}
            </div>

            {/* Metrics / Stats Bar */}
            {stats.length > 0 && (
              <div className="w-full pt-4">
                <Separator className="mb-6" />
                <dl className="grid w-full grid-cols-3 gap-6">
                  {stats.map((stat, idx) => (
                    <div key={idx} className="space-y-1">
                      <dt className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                        {stat.value}
                      </dt>
                      <dd className="text-xs font-medium text-muted-foreground sm:text-sm">
                        {stat.label}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Puck Component Configuration
 */
export const AboutSectionConfig: ComponentConfig<AboutSectionProps> = {
  label: "About Section",
  fields: {
    imagePosition: {
      type: "radio",
      label: "Image Alignment",
      options: [
        { label: "Left", value: "left" },
        { label: "Right", value: "right" },
      ],
    },
    badgeText: {
      type: "text",
      label: "Eyebrow Badge",
    },
    heading: {
      type: "text",
      label: "Main Heading",
    },
    description: {
      type: "textarea",
      label: "Primary Description",
    },
    secondaryDescription: {
      type: "textarea",
      label: "Secondary Description (Optional)",
    },
    imageUrl: {
      type: "text",
      label: "Image Path / URL",
    },
    imageAlt: {
      type: "text",
      label: "Image Alt Text",
    },
    floatingCardTitle: {
      type: "text",
      label: "Floating Card Title",
    },
    floatingCardSubtitle: {
      type: "text",
      label: "Floating Card Subtitle",
    },
    highlights: {
      type: "array",
      label: "Key Highlights",
      getItemSummary: (item) => item.text || "Highlight item",
      arrayFields: {
        text: { type: "text", label: "Highlight Text" },
      },
    },
    stats: {
      type: "array",
      label: "Key Metrics / Stats",
      getItemSummary: (item) => `${item.value} — ${item.label}`,
      arrayFields: {
        value: { type: "text", label: "Metric Value (e.g. 99.8%)" },
        label: { type: "text", label: "Metric Label" },
      },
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
      label: "Secondary Button Text (Optional)",
    },
    secondaryCtaHref: {
      type: "text",
      label: "Secondary Button Link",
    },
  },
  defaultProps: {
    imagePosition: "left",
    badgeText: "About Our Company",
    heading: "Built on trust, driven by measurable results",
    description:
      "We partner with ambitious enterprises to streamline operations, verify compliance, and accelerate digital transformation. Our cross-functional specialists combine deep domain expertise with modern technology to solve complex business challenges.",
    secondaryDescription:
      "From initial strategy sessions to seamless execution, every engagement is backed by transparent reporting and proven methodologies.",
    imageUrl: "/images/Gemini_Generated_Image_ocxwurocxwurocxw.png",
    imageAlt:
      "Diverse executive team collaborating around a wooden conference table reviewing verified analytics on a tablet",
    floatingCardTitle: "100% Verified Workflows",
    floatingCardSubtitle: "Audited & enterprise-ready delivery",
    highlights: [
      { text: "Dedicated cross-functional specialists" },
      { text: "Real-time milestone & compliance tracking" },
      { text: "End-to-end global enterprise support" },
      { text: "Tailored, scalable business architecture" },
    ],
    stats: [
      { value: "500+", label: "Enterprise Clients" },
      { value: "99.4%", label: "Client Retention" },
      { value: "12+ Yrs", label: "Industry Leadership" },
    ],
    primaryCtaText: "Learn More About Us",
    primaryCtaHref: "/about",
    secondaryCtaText: "Meet the Leadership",
    secondaryCtaHref: "/team",
  },
  render: (props) => <AboutSection {...props} />,
};