"use client";

import Image from "next/image";
import type { ComponentConfig } from "@puckeditor/core";
import { Award, CheckCircle2, ShieldCheck, Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export interface SocialProofLogo {
  name: string;
  logoUrl?: string;
  tagline?: string;
}

export interface SocialProofMetric {
  value: string;
  label: string;
}

export interface SocialProofBarProps {
  eyebrowText: string;
  showRatingBadge: boolean;
  ratingScore: string;
  ratingCountText: string;
  logos: SocialProofLogo[];
  metrics: SocialProofMetric[];
  variant: "clean" | "card" | "subtle-band";
  grayscaleLogos: boolean;
}

export function SocialProofBar({
  eyebrowText,
  showRatingBadge = true,
  ratingScore = "4.9/5",
  ratingCountText = "from 1,200+ verified enterprise reviews",
  logos = [],
  metrics = [],
  variant = "subtle-band",
  grayscaleLogos = true,
}: SocialProofBarProps) {
  const sectionBgClass =
    variant === "subtle-band"
      ? "border-y border-border/60 bg-muted/35"
      : variant === "card"
      ? "bg-background"
      : "border-b border-border/50 bg-background";

  return (
    <section
      aria-label="Social proof and trusted partners"
      className={`relative w-full overflow-hidden py-10 lg:py-14 ${sectionBgClass}`}
    >
      <div className="w-full px-4 sm:px-8 lg:px-16 xl:px-24">
        <div
          className={
            variant === "card"
              ? "w-full rounded-2xl border border-border/70 bg-card/80 p-6 shadow-sm backdrop-blur-sm sm:p-8 lg:p-10"
              : "w-full"
          }
        >
          {/* Top Header Row: Eyebrow + Rating Pill */}
          <div className="flex w-full flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:text-sm">
              {eyebrowText}
            </p>

            {showRatingBadge && (
              <Badge
                variant="outline"
                className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border-border/80 bg-background/90 px-3.5 py-1.5 text-xs font-medium shadow-xs"
              >
                <span className="flex items-center gap-0.5 text-amber-500">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                    />
                  ))}
                </span>
                <span className="font-bold text-foreground">{ratingScore}</span>
                <span className="text-muted-foreground">{ratingCountText}</span>
              </Badge>
            )}
          </div>

          {/* Partner / Client Logos Grid */}
          {logos.length > 0 && (
            <div className="mt-8 grid w-full grid-cols-2 items-center gap-4 sm:grid-cols-3 lg:grid-cols-6 lg:gap-6">
              {logos.map((logo, idx) => (
                <div
                  key={idx}
                  className="group flex h-16 w-full items-center justify-center rounded-xl border border-transparent bg-background/50 px-4 py-3 transition-all duration-200 hover:border-border/80 hover:bg-background hover:shadow-xs"
                >
                  {logo.logoUrl ? (
                    <div className="relative h-8 w-32">
                      <Image
                        src={logo.logoUrl}
                        alt={logo.name}
                        fill
                        sizes="128px"
                        className={`object-contain transition-all duration-300 ${
                          grayscaleLogos
                            ? "opacity-65 grayscale group-hover:opacity-100 group-hover:grayscale-0"
                            : "opacity-90 group-hover:opacity-100"
                        }`}
                      />
                    </div>
                  ) : (
                    /* Crisp typographic fallback badge when no SVG/PNG is uploaded yet */
                    <div className="flex items-center gap-2 text-muted-foreground transition-colors duration-200 group-hover:text-foreground">
                      <ShieldCheck className="h-5 w-5 shrink-0 text-primary/70 transition-colors group-hover:text-primary" />
                      <div className="flex flex-col text-left">
                        <span className="text-sm font-bold tracking-tight">
                          {logo.name}
                        </span>
                        {logo.tagline && (
                          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
                            {logo.tagline}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Optional Trust Metrics Strip */}
          {metrics.length > 0 && (
            <div className="mt-8 w-full">
              <Separator className="mb-6 bg-border/60" />
              <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3 lg:gap-8">
                {metrics.map((metric, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-center gap-3 rounded-lg px-3 py-1.5 text-center sm:justify-start sm:text-left"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      {idx % 2 === 0 ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Award className="h-4 w-4" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-base font-bold tracking-tight text-foreground sm:text-lg">
                        {metric.value}
                      </span>
                      <span className="text-xs font-medium text-muted-foreground sm:text-sm">
                        {metric.label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Puck Component Configuration
 */
export const SocialProofBarConfig: ComponentConfig<SocialProofBarProps> = {
  label: "Social Proof Bar",
  fields: {
    variant: {
      type: "radio",
      label: "Visual Style",
      options: [
        { label: "Subtle Band", value: "subtle-band" },
        { label: "Clean White", value: "clean" },
        { label: "Elevated Card", value: "card" },
      ],
    },
    eyebrowText: {
      type: "text",
      label: "Header Label",
    },
    showRatingBadge: {
      type: "radio",
      label: "Show Star Rating Pill",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    ratingScore: {
      type: "text",
      label: "Rating Score (e.g. 4.9/5)",
    },
    ratingCountText: {
      type: "text",
      label: "Rating Description",
    },
    grayscaleLogos: {
      type: "radio",
      label: "Monochrome Logos Until Hover",
      options: [
        { label: "Yes", value: true },
        { label: "No (Full Color)", value: false },
      ],
    },
    logos: {
      type: "array",
      label: "Client / Partner Logos",
      getItemSummary: (item) => item.name || "Partner Logo",
      arrayFields: {
        name: { type: "text", label: "Company Name" },
        logoUrl: {
          type: "text",
          label: "Logo Image URL (Optional — uses styled wordmark if empty)",
        },
        tagline: {
          type: "text",
          label: "Sub-label (Optional, shown if no image)",
        },
      },
    },
    metrics: {
      type: "array",
      label: "Bottom Trust Highlights (Optional)",
      getItemSummary: (item) => `${item.value} — ${item.label}`,
      arrayFields: {
        value: { type: "text", label: "Highlight Stat (e.g. ISO 27001)" },
        label: { type: "text", label: "Context Label" },
      },
    },
  },
  defaultProps: {
    variant: "subtle-band",
    eyebrowText: "Trusted by fast-growing teams & industry leaders worldwide",
    showRatingBadge: true,
    ratingScore: "4.9/5",
    ratingCountText: "from 1,200+ verified enterprise reviews",
    grayscaleLogos: true,
    logos: [
      { name: "Vanguard Corp", tagline: "Enterprise" },
      { name: "Nexus Global", tagline: "Logistics" },
      { name: "Stratos Cloud", tagline: "Infrastructure" },
      { name: "Meridian Bio", tagline: "Healthcare" },
      { name: "Aether FinTech", tagline: "Banking" },
      { name: "Solstice Energy", tagline: "Renewables" },
    ],
    metrics: [
      { value: "99.99% Uptime", label: "Enterprise SLA guaranteed" },
      { value: "SOC 2 Type II", label: "Certified security & compliance" },
      { value: "40+ Countries", label: "Active global deployments" },
    ],
  },
  render: (props) => <SocialProofBar {...props} />,
};