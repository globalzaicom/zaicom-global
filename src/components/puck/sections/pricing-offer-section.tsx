"use client";

import { useState } from "react";
import Link from "next/link";
import type { ComponentConfig } from "@puckeditor/core";
import {
  ArrowRight,
  Check,
  Clock,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export interface PricingFeature {
  text: string;
  included: boolean;
}

export interface PricingTier {
  name: string;
  tagline: string;
  badge?: string;
  monthlyPrice: string;
  annualPrice: string;
  pricePeriodLabel: string;
  billingNote?: string;
  ctaText: string;
  ctaHref: string;
  highlighted: boolean;
  features: PricingFeature[];
}

export interface GuaranteeItem {
  text: string;
}

export interface PricingOfferProps {
  badgeText: string;
  heading: string;
  subheading: string;
  showBillingToggle: boolean;
  monthlyLabel: string;
  annualLabel: string;
  annualDiscountBadge: string;
  showOfferBanner: boolean;
  offerBannerTag: string;
  offerBannerTitle: string;
  offerBannerDescription: string;
  offerBannerCtaText?: string;
  offerBannerCtaHref?: string;
  tiers: PricingTier[];
  guarantees: GuaranteeItem[];
}

export function PricingOfferSection({
  badgeText,
  heading,
  subheading,
  showBillingToggle = true,
  monthlyLabel = "Monthly",
  annualLabel = "Annual",
  annualDiscountBadge = "Save 20%",
  showOfferBanner = true,
  offerBannerTag = "Limited-Time Onboarding Offer",
  offerBannerTitle = "Get complimentary migration & dedicated onboarding on annual plans",
  offerBannerDescription = "Lock in annual pricing before the end of the quarter and receive white-glove data setup worth $1,500 at zero extra cost.",
  offerBannerCtaText = "Claim Offer",
  offerBannerCtaHref = "/contact?offer=onboarding",
  tiers = [],
  guarantees = [],
}: PricingOfferProps) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">(
    "annual"
  );

  const gridColsClass =
    tiers.length === 1
      ? "grid-cols-1 max-w-xl mx-auto"
      : tiers.length === 2
      ? "grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto"
      : tiers.length === 4
      ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-4"
      : "grid-cols-1 lg:grid-cols-3";

  return (
    <section
      aria-label="Pricing plans and offer details"
      className="relative w-full overflow-hidden bg-background py-20 lg:py-28"
    >
      {/* Ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute left-1/2 top-16 h-128 w-3xl -translate-x-1/2 rounded-full bg-primary/8 blur-3xl" />
      </div>

      <div className="w-full px-4 sm:px-8 lg:px-16 xl:px-24">
        {/* Section Header */}
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          {badgeText && (
            <Badge
              variant="secondary"
              className="mb-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium tracking-wide"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {badgeText}
            </Badge>
          )}

          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
            {heading}
          </h2>

          {subheading && (
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              {subheading}
            </p>
          )}

          {/* Monthly / Annual Billing Switcher */}
          {showBillingToggle && (
            <div className="mt-8 inline-flex items-center rounded-full border border-border/80 bg-muted/50 p-1.5 shadow-xs">
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={`rounded-full px-5 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                  billingCycle === "monthly"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {monthlyLabel}
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("annual")}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                  billingCycle === "annual"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{annualLabel}</span>
                {annualDiscountBadge && (
                  <Badge className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400">
                    {annualDiscountBadge}
                  </Badge>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Optional Promotional / Offer Details Callout Banner */}
        {showOfferBanner && offerBannerTitle && (
          <div className="mt-10 w-full rounded-2xl border border-primary/30 bg-linear-to-r from-primary/10 via-primary/5 to-emerald-500/10 p-5 shadow-xs sm:p-6 lg:px-8">
            <div className="flex w-full flex-col items-start justify-between gap-4 lg:flex-row lg:items-center">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2">
                  <Badge className="bg-primary text-primary-foreground">
                    <Tag className="mr-1 h-3 w-3" />
                    {offerBannerTag}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    Available for new workspaces
                  </span>
                </div>
                <h3 className="text-base font-bold text-foreground sm:text-lg">
                  {offerBannerTitle}
                </h3>
                {offerBannerDescription && (
                  <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {offerBannerDescription}
                  </p>
                )}
              </div>

              {offerBannerCtaText && (
                <Button
                  variant="default"
                  size="default"
                  className="shrink-0 gap-1.5 rounded-lg shadow-sm"
                >
                  <Link href={offerBannerCtaHref || "#"}>
                    {offerBannerCtaText}
                    
                  </Link>
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Pricing Tiers Grid */}
        <div
          className={`mt-12 grid w-full items-stretch gap-6 lg:gap-8 ${gridColsClass}`}
        >
          {tiers.map((tier, idx) => {
            const activePrice =
              showBillingToggle && billingCycle === "annual"
                ? tier.annualPrice
                : tier.monthlyPrice;

            const isCustomPrice = /^[a-zA-Z]/.test(activePrice.trim());

            return (
              <Card
                key={idx}
                className={`relative flex w-full flex-col justify-between overflow-hidden transition-all duration-300 ${
                  tier.highlighted
                    ? "border-primary bg-card shadow-2xl ring-2 ring-primary/25 lg:-translate-y-2"
                    : "border-border/75 bg-card/90 shadow-sm hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
                }`}
              >
                {/* Top Highlight Strip */}
                {tier.highlighted && (
                  <div className="h-1.5 w-full bg-gradient-to-r from-primary via-emerald-500 to-primary" />
                )}

                <div>
                  <CardHeader className="space-y-4 pb-6">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                        {tier.name}
                      </CardTitle>

                      {tier.badge && (
                        <Badge
                          variant={tier.highlighted ? "default" : "secondary"}
                          className="rounded-full px-3 py-0.5 text-xs font-semibold"
                        >
                          {tier.badge}
                        </Badge>
                      )}
                    </div>

                    <CardDescription className="min-h-[2.75rem] text-sm leading-relaxed">
                      {tier.tagline}
                    </CardDescription>

                    {/* Price Display */}
                    <div className="pt-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                          {activePrice}
                        </span>
                        {!isCustomPrice && tier.pricePeriodLabel && (
                          <span className="text-sm font-medium text-muted-foreground">
                            {tier.pricePeriodLabel}
                          </span>
                        )}
                      </div>
                      {tier.billingNote && (
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          {tier.billingNote}
                        </p>
                      )}
                    </div>

                    {/* Primary Plan CTA */}
                    <div className="pt-2">
                      <Button

                        size="lg"
                        variant={tier.highlighted ? "default" : "outline"}
                        className="w-full gap-2 rounded-lg font-semibold shadow-xs"
                      >
                        <Link href={tier.ctaHref || "#"}>
                          {tier.ctaText}
                         
                        </Link>
                      </Button>
                    </div>
                  </CardHeader>

                  <Separator className="bg-border/60" />

                  {/* Included / Excluded Features List */}
                  <CardContent className="pt-6">
                    <p className="mb-4 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      What&apos;s Included
                    </p>
                    <ul className="space-y-3">
                      {(tier.features || []).map((feat, fIdx) => (
                        <li
                          key={fIdx}
                          className={`flex items-start gap-3 text-sm leading-snug ${
                            feat.included
                              ? "text-foreground"
                              : "text-muted-foreground/60 line-through"
                          }`}
                        >
                          {feat.included ? (
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                              <Check className="h-3 w-3 stroke-[2.5]" />
                            </span>
                          ) : (
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground/60">
                              <X className="h-3 w-3" />
                            </span>
                          )}
                          <span>{feat.text}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </div>

                <CardFooter className="pt-4">
                  <div className="flex w-full items-center justify-center gap-1.5 border-t border-border/50 pt-4 text-xs text-muted-foreground">
                    <HelpCircle className="h-3.5 w-3.5 text-primary/70" />
                    <span>Need custom volume? Talk to our team</span>
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>

        {/* Bottom Guarantee & Risk-Reversal Strip */}
        {guarantees.length > 0 && (
          <div className="mt-14 w-full rounded-2xl border border-border/60 bg-muted/35 px-6 py-5">
            <div className="flex w-full flex-wrap items-center justify-center gap-x-10 gap-y-3">
              {guarantees.map((item, gIdx) => (
                <div
                  key={gIdx}
                  className="flex items-center gap-2 text-xs font-medium text-foreground sm:text-sm"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Puck Component Configuration
 */
export const PricingOfferConfig: ComponentConfig<PricingOfferProps> = {
  label: "Pricing & Offer Details",
  fields: {
    badgeText: {
      type: "text",
      label: "Eyebrow Badge",
    },
    heading: {
      type: "text",
      label: "Main Heading",
    },
    subheading: {
      type: "textarea",
      label: "Subheading",
    },
    showBillingToggle: {
      type: "radio",
      label: "Show Monthly / Annual Toggle",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    monthlyLabel: {
      type: "text",
      label: "Monthly Toggle Label",
    },
    annualLabel: {
      type: "text",
      label: "Annual Toggle Label",
    },
    annualDiscountBadge: {
      type: "text",
      label: "Annual Savings Badge",
    },
    showOfferBanner: {
      type: "radio",
      label: "Show Promotional Offer Banner",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    offerBannerTag: {
      type: "text",
      label: "Offer Banner Pill",
    },
    offerBannerTitle: {
      type: "text",
      label: "Offer Banner Headline",
    },
    offerBannerDescription: {
      type: "textarea",
      label: "Offer Banner Details",
    },
    offerBannerCtaText: {
      type: "text",
      label: "Offer Banner Button Text",
    },
    offerBannerCtaHref: {
      type: "text",
      label: "Offer Banner Button Link",
    },
    tiers: {
      type: "array",
      label: "Pricing Plans / Tiers",
      getItemSummary: (item) => `${item.name || "Plan"} (${item.monthlyPrice})`,
      arrayFields: {
        name: { type: "text", label: "Plan Name" },
        tagline: { type: "textarea", label: "Plan Summary" },
        badge: {
          type: "text",
          label: "Top Badge (e.g. Most Popular — Optional)",
        },
        monthlyPrice: {
          type: "text",
          label: "Monthly Price (e.g. $49 or Custom)",
        },
        annualPrice: {
          type: "text",
          label: "Annual Price (e.g. $39 or Custom)",
        },
        pricePeriodLabel: {
          type: "text",
          label: "Period Label (e.g. / month per workspace)",
        },
        billingNote: {
          type: "text",
          label: "Billing Footnote (e.g. Billed annually)",
        },
        highlighted: {
          type: "radio",
          label: "Featured / Highlighted Plan",
          options: [
            { label: "Standard", value: false },
            { label: "Featured (Elevated)", value: true },
          ],
        },
        ctaText: { type: "text", label: "Button Text" },
        ctaHref: { type: "text", label: "Button Link" },
        features: {
          type: "array",
          label: "Plan Features",
          getItemSummary: (f) => f.text || "Feature",
          arrayFields: {
            text: { type: "text", label: "Feature Description" },
            included: {
              type: "radio",
              label: "Status",
              options: [
                { label: "Included (Check)", value: true },
                { label: "Not Included (Muted)", value: false },
              ],
            },
          },
        },
      },
    },
    guarantees: {
      type: "array",
      label: "Bottom Guarantee / Trust Badges",
      getItemSummary: (g) => g.text || "Guarantee",
      arrayFields: {
        text: { type: "text", label: "Guarantee Text" },
      },
    },
  },
  defaultProps: {
    badgeText: "Transparent Pricing",
    heading: "Predictable plans built to scale with your operations",
    subheading:
      "Start with a 14-day full-access trial. Upgrade, downgrade, or customize seats anytime with zero hidden implementation fees.",
    showBillingToggle: true,
    monthlyLabel: "Monthly",
    annualLabel: "Annual",
    annualDiscountBadge: "Save 20%",
    showOfferBanner: true,
    offerBannerTag: "Limited-Time Onboarding Offer",
    offerBannerTitle:
      "Get complimentary migration & dedicated onboarding on annual plans",
    offerBannerDescription:
      "Lock in annual pricing before the end of the quarter and receive white-glove data setup worth $1,500 at zero extra cost.",
    offerBannerCtaText: "Claim Offer",
    offerBannerCtaHref: "/contact?offer=onboarding",
    tiers: [
      {
        name: "Starter",
        tagline:
          "Essential automation and real-time tracking for agile teams getting started.",
        monthlyPrice: "$49",
        annualPrice: "$39",
        pricePeriodLabel: "/ month",
        billingNote: "Includes up to 5 team members",
        ctaText: "Start 14-Day Free Trial",
        ctaHref: "/signup?plan=starter",
        highlighted: false,
        features: [
          { text: "Up to 10 active automated workflows", included: true },
          { text: "Real-time dashboard & milestone tracking", included: true },
          { text: "Standard email & chat support", included: true },
          { text: "30-day audit log retention", included: true },
          { text: "Role-based access controls (RBAC)", included: false },
          { text: "Dedicated solutions architect", included: false },
        ],
      },
      {
        name: "Growth",
        tagline:
          "Complete operational command center for scaling organizations with compliance needs.",
        badge: "Most Popular",
        monthlyPrice: "$149",
        annualPrice: "$119",
        pricePeriodLabel: "/ month",
        billingNote: "Includes up to 25 team members",
        ctaText: "Get Started with Growth",
        ctaHref: "/signup?plan=growth",
        highlighted: true,
        features: [
          { text: "Unlimited automated workflows & templates", included: true },
          { text: "Live bottleneck & SLA analytics", included: true },
          { text: "Priority 24/5 support with 2-hr SLA", included: true },
          { text: "Unlimited tamper-evident audit trails", included: true },
          { text: "Granular role-based access controls", included: true },
          { text: "API & webhook integrations", included: true },
        ],
      },
      {
        name: "Enterprise",
        tagline:
          "Custom architecture, dedicated SLAs, and multi-region governance at scale.",
        badge: "Custom SLA",
        monthlyPrice: "Custom",
        annualPrice: "Custom",
        pricePeriodLabel: "",
        billingNote: "Tailored volume & multi-entity licensing",
        ctaText: "Schedule Executive Demo",
        ctaHref: "/contact?plan=enterprise",
        highlighted: false,
        features: [
          { text: "Unlimited workspaces, regions & seats", included: true },
          { text: "SSO / SAML & custom security policies", included: true },
          { text: "99.99% uptime SLA with 24/7 phone support", included: true },
          { text: "SOC 2 & custom compliance reporting", included: true },
          { text: "Dedicated solutions architect", included: true },
          { text: "Custom ERP & data warehouse sync", included: true },
        ],
      },
    ],
    guarantees: [
      { text: "14-day free trial — no credit card required" },
      { text: "Cancel or switch plans anytime in one click" },
      { text: "SOC 2 Type II & ISO 27001 certified infrastructure" },
    ],
  },
  render: (props) => <PricingOfferSection {...props} />,
};