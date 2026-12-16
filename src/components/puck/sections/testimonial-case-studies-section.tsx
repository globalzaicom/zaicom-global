"use client";

import { useState } from "react";
import Link from "next/link";
import type { ComponentConfig } from "@puckeditor/core";
import {
  Building2,
  CheckCircle2,
  Quote,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

export interface CaseStudyMetric {
  value: string;
  label: string;
  delta?: string;
}

export interface CaseStudyItem {
  clientName: string;
  industry: string;
  headline: string;
  challenge: string;
  outcome: string;
  quote: string;
  authorName: string;
  authorRole: string;
  authorAvatarUrl?: string;
  metrics: CaseStudyMetric[];
  caseStudyHref?: string;
  ctaLabel?: string;
}

export interface TestimonialItem {
  quote: string;
  authorName: string;
  authorRole: string;
  company: string;
  avatarUrl?: string;
  rating: number;
  highlightMetric?: string;
  verifiedTag?: string;
}

export interface TestimonialsCaseStudiesProps {
  badgeText: string;
  heading: string;
  subheading: string;
  showCaseStudies: boolean;
  caseStudiesSectionLabel: string;
  caseStudies: CaseStudyItem[];
  testimonialsSectionLabel: string;
  testimonials: TestimonialItem[];
  bottomCtaText?: string;
  bottomCtaHref?: string;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function TestimonialsCaseStudiesSection({
  badgeText,
  heading,
  subheading,
  showCaseStudies = true,
  caseStudiesSectionLabel = "Featured Client Impact Stories",
  caseStudies = [],
  testimonialsSectionLabel = "What Leaders Say",
  testimonials = [],
  bottomCtaText,
  bottomCtaHref,
}: TestimonialsCaseStudiesProps) {
  const [activeCaseIndex, setActiveCaseIndex] = useState(0);

  const safeIndex =
    caseStudies.length > 0 ? Math.min(activeCaseIndex, caseStudies.length - 1) : 0;
  const activeCase = caseStudies[safeIndex];

  return (
    <section
      aria-label="Testimonials and Case Studies"
      className="relative w-full overflow-hidden bg-background py-20 lg:py-28"
    >
      {/* Subtle decorative ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute left-1/4 top-0 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full bg-primary/8 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-[26rem] w-[26rem] translate-x-1/2 rounded-full bg-emerald-500/8 blur-3xl" />
      </div>

      <div className="w-full px-4 sm:px-8 lg:px-16 xl:px-24">
        {/* Section Header */}
        <div className="flex w-full flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl space-y-4">
            {badgeText && (
              <Badge
                variant="secondary"
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium tracking-wide"
              >
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                {badgeText}
              </Badge>
            )}

            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
              {heading}
            </h2>

            {subheading && (
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                {subheading}
              </p>
            )}
          </div>

          {bottomCtaText && (
            <Button
              size="lg"
              variant="outline"
              className="shrink-0 gap-2 rounded-lg"
            >
              <Link href={bottomCtaHref || "#"}>
                {bottomCtaText}
              </Link>
            </Button>
          )}
        </div>

        {/* PART 1: INTERACTIVE FEATURED CASE STUDY SPOTLIGHT */}
        {showCaseStudies && caseStudies.length > 0 && activeCase && (
          <div className="mt-14 w-full space-y-5">
            <div className="flex w-full flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {caseStudiesSectionLabel}
              </p>

              {/* Case Study Switcher Tabs */}
              {caseStudies.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Select a case study"
                  className="flex flex-wrap items-center gap-2"
                >
                  {caseStudies.map((cs, idx) => {
                    const isSelected = idx === safeIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveCaseIndex(idx)}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                          isSelected
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "border border-border/70 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        <Building2 className="h-3.5 w-3.5" />
                        {cs.clientName}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Case Study Card */}
            <Card className="w-full overflow-hidden border-primary/25 bg-card shadow-xl">
              <div className="h-1.5 w-full bg-gradient-to-r from-primary via-emerald-500 to-primary/50" />

              <div className="grid w-full grid-cols-1 lg:grid-cols-12">
                {/* Left Narrative & Executive Quote (7 cols) */}
                <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:p-10">
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Badge className="bg-primary/15 text-primary hover:bg-primary/20">
                        Case Study
                      </Badge>
                      <Badge variant="outline" className="font-medium">
                        {activeCase.industry}
                      </Badge>
                      <span className="text-sm font-semibold text-foreground">
                        • {activeCase.clientName}
                      </span>
                    </div>

                    <h3 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:leading-[1.2]">
                      {activeCase.headline}
                    </h3>

                    {/* Challenge vs Solution Grid */}
                    <div className="grid grid-cols-1 gap-4 rounded-xl border border-border/60 bg-muted/35 p-5 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          The Challenge
                        </p>
                        <p className="text-sm leading-relaxed text-foreground/90">
                          {activeCase.challenge}
                        </p>
                      </div>
                      <div className="space-y-1.5 border-t border-border/60 pt-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                          The Outcome
                        </p>
                        <p className="text-sm leading-relaxed text-foreground/90">
                          {activeCase.outcome}
                        </p>
                      </div>
                    </div>

                    {/* Executive Quote */}
                    <blockquote className="relative rounded-xl border-l-4 border-primary bg-primary/5 py-4 pl-5 pr-4">
                      <Quote className="mb-2 h-5 w-5 text-primary/60" />
                      <p className="text-base italic leading-relaxed text-foreground sm:text-lg">
                        &ldquo;{activeCase.quote}&rdquo;
                      </p>
                    </blockquote>
                  </div>

                  {/* Author & Read Case Study Link */}
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-6">
                    <div className="flex items-center gap-3.5">
                      <Avatar className="h-11 w-11 border border-border">
                        {activeCase.authorAvatarUrl && (
                          <AvatarImage
                            src={activeCase.authorAvatarUrl}
                            alt={activeCase.authorName}
                          />
                        )}
                        <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
                          {getInitials(activeCase.authorName)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {activeCase.authorName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {activeCase.authorRole}, {activeCase.clientName}
                        </p>
                      </div>
                    </div>

                    {activeCase.caseStudyHref && (
                      <Button variant="default" className="gap-1.5 rounded-lg">
                        <Link href={activeCase.caseStudyHref}>
                          {activeCase.ctaLabel || "Read Full Case Study"}
                          
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>

                {/* Right Quantifiable Impact Panel (5 cols) */}
                <div className="flex flex-col justify-between border-t border-border/60 bg-muted/40 p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:p-10">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                      <TrendingUp className="h-4 w-4" />
                      Verified Business Impact
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Measurable improvements recorded within 90 days of deployment.
                    </p>
                  </div>

                  <div className="my-6 space-y-4">
                    {(activeCase.metrics || []).map((metric, mIdx) => (
                      <div
                        key={mIdx}
                        className="rounded-xl border border-border/80 bg-background p-5 shadow-xs"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                            {metric.value}
                          </span>
                          {metric.delta && (
                            <Badge
                              variant="secondary"
                              className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            >
                              {metric.delta}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1.5 text-sm font-medium text-muted-foreground">
                          {metric.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>Metrics audited & approved for publication</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* PART 2: VERIFIED TESTIMONIALS GRID */}
        {testimonials.length > 0 && (
          <div className="mt-16 w-full space-y-6">
            {showCaseStudies && caseStudies.length > 0 && (
              <>
                <Separator className="bg-border/60" />
                <p className="pt-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {testimonialsSectionLabel}
                </p>
              </>
            )}

            <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3 lg:gap-8">
              {testimonials.map((item, idx) => {
                const starCount = Math.max(1, Math.min(5, item.rating || 5));

                return (
                  <Card
                    key={idx}
                    className="flex w-full flex-col justify-between border-border/70 bg-card/90 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-lg"
                  >
                    <CardHeader className="space-y-4 pb-3">
                      <div className="flex items-center justify-between gap-2">
                        {/* 5-Star Rating */}
                        <div
                          aria-label={`${starCount} out of 5 stars`}
                          className="flex items-center gap-0.5"
                        >
                          {[...Array(starCount)].map((_, sIdx) => (
                            <Star
                              key={sIdx}
                              className="h-4 w-4 fill-amber-400 text-amber-400"
                            />
                          ))}
                        </div>

                        {item.highlightMetric && (
                          <Badge
                            variant="secondary"
                            className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400"
                          >
                            {item.highlightMetric}
                          </Badge>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="flex-1 pt-0">
                      <blockquote className="text-sm leading-relaxed text-foreground/95 sm:text-base">
                        &ldquo;{item.quote}&rdquo;
                      </blockquote>
                    </CardContent>

                    <CardFooter className="pt-4">
                      <div className="flex w-full items-center justify-between gap-3 border-t border-border/60 pt-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10 border border-border">
                            {item.avatarUrl && (
                              <AvatarImage
                                src={item.avatarUrl}
                                alt={item.authorName}
                              />
                            )}
                            <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
                              {getInitials(item.authorName)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <CardTitle className="text-sm font-semibold text-foreground">
                              {item.authorName}
                            </CardTitle>
                            <CardDescription className="text-xs">
                              {item.authorRole} • {item.company}
                            </CardDescription>
                          </div>
                        </div>

                        {item.verifiedTag && (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {item.verifiedTag}
                          </span>
                        )}
                      </div>
                    </CardFooter>
                  </Card>
                );
              })}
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
export const TestimonialsCaseStudiesConfig: ComponentConfig<TestimonialsCaseStudiesProps> =
  {
    label: "Testimonials & Case Studies",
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
      showCaseStudies: {
        type: "radio",
        label: "Show Featured Case Study Spotlight",
        options: [
          { label: "Show", value: true },
          { label: "Hide (Testimonials Only)", value: false },
        ],
      },
      caseStudiesSectionLabel: {
        type: "text",
        label: "Case Studies Sub-label",
      },
      caseStudies: {
        type: "array",
        label: "Featured Case Studies",
        getItemSummary: (item) => item.clientName || "Case Study",
        arrayFields: {
          clientName: { type: "text", label: "Client / Company Name" },
          industry: { type: "text", label: "Industry" },
          headline: { type: "text", label: "Case Study Headline" },
          challenge: { type: "textarea", label: "The Challenge" },
          outcome: { type: "textarea", label: "The Outcome" },
          quote: { type: "textarea", label: "Executive Quote" },
          authorName: { type: "text", label: "Executive Name" },
          authorRole: { type: "text", label: "Executive Title" },
          authorAvatarUrl: {
            type: "text",
            label: "Avatar Image URL (Optional)",
          },
          metrics: {
            type: "array",
            label: "KPI Impact Metrics (Max 3 recommended)",
            getItemSummary: (m) => `${m.value} — ${m.label}`,
            arrayFields: {
              value: { type: "text", label: "Metric Value (e.g. 68%)" },
              label: { type: "text", label: "Metric Description" },
              delta: { type: "text", label: "Badge Pill (e.g. +42% YoY)" },
            },
          },
          ctaLabel: { type: "text", label: "Button Label" },
          caseStudyHref: { type: "text", label: "Case Study Link (Optional)" },
        },
      },
      testimonialsSectionLabel: {
        type: "text",
        label: "Testimonials Grid Sub-label",
      },
      testimonials: {
        type: "array",
        label: "Client Testimonials",
        getItemSummary: (item) =>
          `${item.authorName || "Client"} — ${item.company || ""}`,
        arrayFields: {
          quote: { type: "textarea", label: "Testimonial Quote" },
          authorName: { type: "text", label: "Person Name" },
          authorRole: { type: "text", label: "Job Title" },
          company: { type: "text", label: "Company" },
          avatarUrl: { type: "text", label: "Avatar Image URL (Optional)" },
          rating: {
            type: "number",
            label: "Star Rating (1 to 5)",
            min: 1,
            max: 5,
          },
          highlightMetric: {
            type: "text",
            label: "Outcome Pill (e.g. Saved 14 hrs/wk)",
          },
          verifiedTag: {
            type: "text",
            label: "Verification Label (e.g. Verified Client)",
          },
        },
      },
      bottomCtaText: {
        type: "text",
        label: "Header Button Text (Optional)",
      },
      bottomCtaHref: {
        type: "text",
        label: "Header Button Link",
      },
    },
    defaultProps: {
      badgeText: "Customer Proof & ROI",
      heading: "Real results from teams operating at scale",
      subheading:
        "See how operations, compliance, and leadership teams cut manual overhead and accelerate delivery with measurable, audited outcomes.",
      showCaseStudies: true,
      caseStudiesSectionLabel: "Featured Client Impact Stories",
      caseStudies: [
        {
          clientName: "Nexus Global Logistics",
          industry: "Supply Chain & Enterprise Ops",
          headline:
            "How Nexus Global cut multi-region compliance turnaround from 5 days to under 4 hours",
          challenge:
            "Regional hubs relied on disconnected spreadsheets and manual email approvals, creating shipping bottlenecks and frequent audit rework.",
          outcome:
            "Centralized intake, automated validation rules, and live SLA dashboards eliminated manual handoffs across 18 regional distribution centers.",
          quote:
            "We recovered hundreds of operational hours in the first quarter alone. Every compliance check is now verified in real time with a complete audit trail.",
          authorName: "Rohan Kulkarni",
          authorRole: "VP of Global Operations",
          metrics: [
            {
              value: "92%",
              label: "Faster approval & verification cycle",
              delta: "5 days → 4 hrs",
            },
            {
              value: "$480K",
              label: "Annual administrative overhead saved",
              delta: "ROI in 60 days",
            },
            {
              value: "100%",
              label: "First-pass compliance audit accuracy",
              delta: "Zero findings",
            },
          ],
          ctaLabel: "Read Full Case Study",
          caseStudyHref: "/case-studies/nexus-global",
        },
        {
          clientName: "Meridian Health Partners",
          industry: "Healthcare & Clinical Services",
          headline:
            "Scaling partner onboarding across 140+ clinics without adding administrative headcount",
          challenge:
            "Credential verification and vendor onboarding stalled in manual document reviews, delaying clinic launches by weeks.",
          outcome:
            "Automated document workflows and role-based portals standardized onboarding while maintaining strict regulatory governance.",
          quote:
            "What used to take three coordinators and endless follow-ups now runs smoothly with complete visibility for every department head.",
          authorName: "Dr. Ananya Sharma",
          authorRole: "Chief Operating Officer",
          metrics: [
            {
              value: "3.4x",
              label: "Increase in monthly partner onboarding capacity",
              delta: "+240% throughput",
            },
            {
              value: "18 hrs",
              label: "Saved per coordinator every week",
              delta: "Automated checks",
            },
          ],
          ctaLabel: "Read Full Case Study",
          caseStudyHref: "/case-studies/meridian-health",
        },
      ],
      testimonialsSectionLabel: "Verified Reviews from Industry Leaders",
      testimonials: [
        {
          quote:
            "Implementation took less than two weeks, and our regional managers adopted it immediately. The live bottleneck visibility alone paid for the platform.",
          authorName: "Vikramaditya Nair",
          authorRole: "Director of Transformation",
          company: "Stratos Infrastructure",
          rating: 5,
          highlightMetric: "2-week rollout",
          verifiedTag: "Verified",
        },
        {
          quote:
            "Before switching, preparing for quarterly audits meant scrambling across four systems. Now we export verified records in two clicks.",
          authorName: "Meera Krishnan",
          authorRole: "Head of Risk & Compliance",
          company: "Aether Financial",
          rating: 5,
          highlightMetric: "80% faster audits",
          verifiedTag: "Verified",
        },
        {
          quote:
            "Clean, intuitive, and rock-solid under heavy load. Their team understood our enterprise workflows from day one and delivered beyond expectations.",
          authorName: "Daniel Mercer",
          authorRole: "SVP of Service Delivery",
          company: "Vanguard Systems",
          rating: 5,
          highlightMetric: "99.99% uptime",
          verifiedTag: "Verified",
        },
      ],
      bottomCtaText: "Browse All Customer Stories",
      bottomCtaHref: "/customers",
    },
    render: (props) => <TestimonialsCaseStudiesSection {...props} />,
  };