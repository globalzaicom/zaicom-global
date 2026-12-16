"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { ComponentConfig } from "@puckeditor/core";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  HelpCircle,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface FaqItem {
  category?: string;
  question: string;
  answer: string;
}

export interface CtaTrustPoint {
  text: string;
}

export interface FaqFinalCtaProps {
  // FAQ Settings
  faqBadgeText: string;
  faqHeading: string;
  faqSubheading: string;
  showFaqCategories: boolean;
  faqs: FaqItem[];
  // Sidebar Support Card
  showSupportCard: boolean;
  supportCardTitle: string;
  supportCardDescription: string;
  supportCardButtonText: string;
  supportCardButtonHref: string;
  supportEmail?: string;
  // Final CTA Banner Settings
  showFinalCta: boolean;
  ctaBadgeText: string;
  ctaHeading: string;
  ctaDescription: string;
  primaryCtaText: string;
  primaryCtaHref: string;
  secondaryCtaText?: string;
  secondaryCtaHref?: string;
  ctaTrustPoints: CtaTrustPoint[];
}

export function FaqFinalCtaSection({
  faqBadgeText,
  faqHeading,
  faqSubheading,
  showFaqCategories = true,
  faqs = [],
  showSupportCard = true,
  supportCardTitle = "Still have specific questions?",
  supportCardDescription = "Our solutions specialists are ready to walk through your exact workflow, security requirements, or custom deployment needs.",
  supportCardButtonText = "Talk to Our Team",
  supportCardButtonHref = "/contact",
  supportEmail = "support@example.com",
  showFinalCta = true,
  ctaBadgeText = "Ready to Get Started?",
  ctaHeading = "Transform how your team operates—starting today",
  ctaDescription = "Join hundreds of high-performing organizations streamlining approvals, compliance, and delivery with complete confidence.",
  primaryCtaText = "Start Free 14-Day Trial",
  primaryCtaHref = "/signup",
  secondaryCtaText = "Schedule Live Demo",
  secondaryCtaHref = "/demo",
  ctaTrustPoints = [],
}: FaqFinalCtaProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = React.useMemo(() => {
    const unique = Array.from(
      new Set(
        faqs
          .map((item) => item.category?.trim())
          .filter((c): c is string => Boolean(c))
      )
    );
    return ["All", ...unique];
  }, [faqs]);

  const filteredFaqs =
    selectedCategory === "All"
      ? faqs
      : faqs.filter((item) => item.category?.trim() === selectedCategory);

  return (
    <section
      aria-label="Frequently asked questions and final call to action"
      className="relative w-full overflow-hidden bg-background py-20 lg:py-28"
    >
      {/* Subtle ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute left-0 top-20 h-[28rem] w-[28rem] rounded-full bg-primary/6 blur-3xl" />
        <div className="absolute bottom-10 right-0 h-[32rem] w-[32rem] rounded-full bg-emerald-500/8 blur-3xl" />
      </div>

      <div className="w-full px-4 sm:px-8 lg:px-16 xl:px-24">
        {/* PART 1: FAQ SECTION */}
        <div className="grid w-full grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Sticky Intro & Support Card (5 Cols) */}
          <div className="flex flex-col space-y-6 lg:sticky lg:top-24 lg:col-span-5">
            {faqBadgeText && (
              <div>
                <Badge
                  variant="secondary"
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium tracking-wide"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-primary" />
                  {faqBadgeText}
                </Badge>
              </div>
            )}

            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.5rem] lg:leading-[1.15]">
              {faqHeading}
            </h2>

            {faqSubheading && (
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                {faqSubheading}
              </p>
            )}

            {/* Direct Support Card */}
            {showSupportCard && (
              <Card className="mt-2 border-border/75 bg-muted/35 shadow-xs">
                <CardHeader className="space-y-2 pb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg font-bold text-foreground">
                    {supportCardTitle}
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    {supportCardDescription}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-2">
                  {supportCardButtonText && (
                    <Button
                      variant="outline"
                      className="w-full gap-2 rounded-lg bg-background font-semibold"
                    >
                      <Link href={supportCardButtonHref || "#"}>
                        {supportCardButtonText}
                      </Link>
                    </Button>
                  )}

                  {supportEmail && (
                    <div className="flex items-center justify-center gap-2 pt-1 text-xs text-muted-foreground">
                      <Mail className="h-3.5 w-3.5 text-primary" />
                      <span>Or email us directly at</span>
                      <a
                        href={`mailto:${supportEmail}`}
                        className="font-semibold text-foreground underline-offset-4 hover:underline"
                      >
                        {supportEmail}
                      </a>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Accordion Column (7 Cols) */}
          <div className="w-full space-y-6 lg:col-span-7">
            {/* Optional Category Filter Pills */}
            {showFaqCategories && categories.length > 2 && (
              <div
                role="tablist"
                aria-label="Filter questions by topic"
                className="flex flex-wrap items-center gap-2"
              >
                {categories.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(category)}
                      className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200 sm:text-sm ${
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "border border-border/70 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Shadcn Accordion */}
            <div className="w-full rounded-2xl border border-border/75 bg-card/90 px-6 py-2 shadow-sm sm:px-8">
              <Accordion
                defaultValue={["faq-0"]}
                className="w-full"
              >
                {filteredFaqs.map((faq, idx) => (
                  <AccordionItem
                    key={idx}
                    value={`faq-${idx}`}
                    className="border-border/60 last:border-b-0"
                  >
                    <AccordionTrigger className="py-5 text-left text-base font-semibold leading-snug text-foreground hover:text-primary hover:no-underline sm:text-lg">
                      <div className="flex flex-col items-start gap-1 pr-4">
                        {faq.category && (
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-primary/80">
                            {faq.category}
                          </span>
                        )}
                        <span>{faq.question}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </div>

        {/* PART 2: HIGH-IMPACT FINAL CTA BANNER */}
        {showFinalCta && (
          <div className="relative mt-20 w-full overflow-hidden rounded-3xl border border-primary/25 bg-primary px-6 py-14 text-primary-foreground shadow-2xl sm:px-12 sm:py-16 lg:mt-28 lg:px-20 lg:py-20">
            {/* Decorative Geometric Glows inside CTA */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_55%)]"
            />

            <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
              {ctaBadgeText && (
                <Badge className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-4 py-1 text-xs font-semibold tracking-wide text-primary-foreground backdrop-blur-xs hover:bg-white/20">
                  <Sparkles className="h-3.5 w-3.5" />
                  {ctaBadgeText}
                </Badge>
              )}

              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                {ctaHeading}
              </h2>

              {ctaDescription && (
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-primary-foreground/85 sm:text-lg">
                  {ctaDescription}
                </p>
              )}

              {/* Primary & Secondary Action Buttons */}
              <div className="mt-8 flex w-full flex-col items-center justify-center gap-3.5 sm:w-auto sm:flex-row">
                {primaryCtaText && (
                  <Button
                    size="lg"
                    variant="secondary"
                    className="w-full gap-2 rounded-xl px-8 text-base font-bold shadow-lg transition-transform duration-200 hover:scale-[1.02] sm:w-auto"
                  >
                    <Link href={primaryCtaHref || "#"}>
                      {primaryCtaText}
                    
                    </Link>
                  </Button>
                )}

                {secondaryCtaText && (
                  <Button
                   
                    size="lg"
                    variant="outline"
                    className="w-full gap-2 rounded-xl border-white/30 bg-white/10 px-8 text-base font-semibold text-primary-foreground backdrop-blur-xs hover:bg-white/20 hover:text-primary-foreground sm:w-auto"
                  >
                    <Link href={secondaryCtaHref || "#"}>
                      
                      {secondaryCtaText}
                    </Link>
                  </Button>
                )}
              </div>

              {/* Risk-Reversal Micro-Copy Points */}
              {ctaTrustPoints.length > 0 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-2.5 border-t border-white/15 pt-6 text-xs font-medium text-primary-foreground/90 sm:text-sm">
                  {ctaTrustPoints.map((point, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      {idx === 0 ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
                      )}
                      <span>{point.text}</span>
                    </div>
                  ))}
                </div>
              )}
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
export const FaqFinalCtaConfig: ComponentConfig<FaqFinalCtaProps> = {
  label: "FAQ & Final CTA Banner",
  fields: {
    faqBadgeText: {
      type: "text",
      label: "FAQ Eyebrow Badge",
    },
    faqHeading: {
      type: "text",
      label: "FAQ Main Heading",
    },
    faqSubheading: {
      type: "textarea",
      label: "FAQ Subheading",
    },
    showFaqCategories: {
      type: "radio",
      label: "Show FAQ Topic Filter Tabs",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    faqs: {
      type: "array",
      label: "Questions & Answers",
      getItemSummary: (item) => item.question || "FAQ Item",
      arrayFields: {
        category: {
          type: "text",
          label: "Topic Tag (e.g. Billing, Security, Setup — Optional)",
        },
        question: { type: "text", label: "Question" },
        answer: { type: "textarea", label: "Answer" },
      },
    },
    showSupportCard: {
      type: "radio",
      label: "Show Sidebar Support Card",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    supportCardTitle: {
      type: "text",
      label: "Support Card Heading",
    },
    supportCardDescription: {
      type: "textarea",
      label: "Support Card Description",
    },
    supportCardButtonText: {
      type: "text",
      label: "Support Button Text",
    },
    supportCardButtonHref: {
      type: "text",
      label: "Support Button Link",
    },
    supportEmail: {
      type: "text",
      label: "Direct Support Email (Optional)",
    },
    showFinalCta: {
      type: "radio",
      label: "Show Bottom Final CTA Banner",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    ctaBadgeText: {
      type: "text",
      label: "CTA Banner Pill",
    },
    ctaHeading: {
      type: "text",
      label: "CTA Banner Headline",
    },
    ctaDescription: {
      type: "textarea",
      label: "CTA Banner Subtext",
    },
    primaryCtaText: {
      type: "text",
      label: "Primary CTA Button Text",
    },
    primaryCtaHref: {
      type: "text",
      label: "Primary CTA Button Link",
    },
    secondaryCtaText: {
      type: "text",
      label: "Secondary CTA Button Text (Optional)",
    },
    secondaryCtaHref: {
      type: "text",
      label: "Secondary CTA Button Link",
    },
    ctaTrustPoints: {
      type: "array",
      label: "CTA Bottom Trust Points",
      getItemSummary: (item) => item.text || "Trust point",
      arrayFields: {
        text: { type: "text", label: "Micro-copy Text" },
      },
    },
  },
  defaultProps: {
    faqBadgeText: "Frequently Asked Questions",
    faqHeading: "Everything you need to know before getting started",
    faqSubheading:
      "Clear answers on onboarding, security compliance, billing flexibility, and enterprise integrations.",
    showFaqCategories: true,
    faqs: [
      {
        category: "Onboarding",
        question: "How long does implementation and team onboarding take?",
        answer:
          "Most teams configure their workspaces and launch their first automated workflows within 48 hours. For multi-region enterprise deployments with custom ERP integrations, our solutions architects complete full migration within 1 to 2 weeks.",
      },
      {
        category: "Security",
        question: "How is our sensitive operational data protected?",
        answer:
          "All data is encrypted in transit (TLS 1.3) and at rest (AES-256). We maintain SOC 2 Type II and ISO 27001 certifications, enforce granular role-based access controls (RBAC), and keep immutable audit logs for every action.",
      },
      {
        category: "Billing",
        question: "Can we switch plans or adjust team seats mid-cycle?",
        answer:
          "Yes. You can upgrade, downgrade, or add team seats at any time directly from your workspace billing settings. Upgrades are prorated automatically, and there are zero cancellation penalties.",
      },
      {
        category: "Integrations",
        question: "Does it integrate with our existing ERP, CRM, and identity tools?",
        answer:
          "Yes. We provide native connectors for major cloud storage providers, ERPs, Slack/Teams notifications, SAML/SSO identity providers, and full REST/webhook APIs for custom internal systems.",
      },
      {
        category: "Onboarding",
        question: "Do you offer a free trial before committing to a plan?",
        answer:
          "Every new workspace starts with a full-featured 14-day free trial—no credit card required. You can test real workflows with your team and export all your configurations seamlessly when you subscribe.",
      },
    ],
    showSupportCard: true,
    supportCardTitle: "Still have specific questions?",
    supportCardDescription:
      "Our solutions specialists are ready to walk through your exact workflow, security requirements, or custom deployment needs.",
    supportCardButtonText: "Talk to Our Team",
    supportCardButtonHref: "/contact",
    supportEmail: "solutions@company.com",
    showFinalCta: true,
    ctaBadgeText: "Start Your Transformation",
    ctaHeading: "Ready to eliminate bottlenecks and scale with confidence?",
    ctaDescription:
      "Launch your workspace in minutes or book a tailored walkthrough with our specialists to see how your team can save hours every week.",
    primaryCtaText: "Start Free 14-Day Trial",
    primaryCtaHref: "/signup",
    secondaryCtaText: "Book a Live Demo",
    secondaryCtaHref: "/demo",
    ctaTrustPoints: [
      { text: "14-day full-access free trial" },
      { text: "No credit card required" },
      { text: "Dedicated onboarding support included" },
    ],
  },
  render: (props) => <FaqFinalCtaSection {...props} />,
};