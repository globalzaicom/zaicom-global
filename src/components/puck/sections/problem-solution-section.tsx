"use client";

import Link from "next/link";
import type { ComponentConfig } from "@puckeditor/core";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export interface ComparisonPoint {
  title: string;
  description: string;
}

export interface ProblemSolutionProps {
  badgeText: string;
  heading: string;
  subheading: string;
  problemBadge: string;
  problemTitle: string;
  problemSubtitle: string;
  problems: ComparisonPoint[];
  solutionBadge: string;
  solutionTitle: string;
  solutionSubtitle: string;
  solutions: ComparisonPoint[];
  bottomCalloutText?: string;
  ctaText?: string;
  ctaHref?: string;
}

export function ProblemSolutionSection({
  badgeText,
  heading,
  subheading,
  problemBadge,
  problemTitle,
  problemSubtitle,
  problems = [],
  solutionBadge,
  solutionTitle,
  solutionSubtitle,
  solutions = [],
  bottomCalloutText,
  ctaText,
  ctaHref,
}: ProblemSolutionProps) {
  return (
    <section
      aria-label="Problem and Solution comparison"
      className="relative w-full overflow-hidden bg-background py-20 lg:py-28"
    >
      {/* Subtle split ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-24 top-1/3 h-96 w-96 rounded-full bg-destructive/5 blur-3xl" />
        <div className="absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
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
        </div>

        {/* Side-by-Side Comparison Grid */}
        <div className="relative mt-14 grid w-full grid-cols-1 items-stretch gap-8 lg:grid-cols-2 lg:gap-10">
          {/* Center Transformation Connector (Desktop) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 lg:flex"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-primary shadow-md ring-4 ring-background">
              <ArrowRight className="h-5 w-5" />
            </div>
          </div>

          {/* LEFT CARD: THE PROBLEM (THE OLD WAY) */}
          <Card className="relative flex w-full flex-col overflow-hidden border-destructive/25 bg-muted/30 shadow-sm">
            {/* Top accent bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-destructive/50 via-destructive/30 to-transparent" />

            <CardHeader className="space-y-3 pb-6">
              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant="outline"
                  className="border-destructive/30 bg-destructive/10 text-destructive"
                >
                  <AlertCircle className="mr-1.5 h-3.5 w-3.5" />
                  {problemBadge}
                </Badge>
              </div>
              <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
                {problemTitle}
              </CardTitle>
              {problemSubtitle && (
                <CardDescription className="text-sm leading-relaxed sm:text-base">
                  {problemSubtitle}
                </CardDescription>
              )}
            </CardHeader>

            <Separator className="bg-border/60" />

            <CardContent className="flex-1 pt-6">
              <ul className="space-y-5">
                {problems.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3.5">
                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                      <XCircle className="h-4 w-4" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold leading-snug text-foreground sm:text-base">
                        {item.title}
                      </p>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {item.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Mobile Directional Divider */}
          <div
            aria-hidden="true"
            className="flex items-center justify-center lg:hidden"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-primary shadow-sm">
              <ArrowDown className="h-4 w-4" />
            </div>
          </div>

          {/* RIGHT CARD: THE SOLUTION (THE NEW WAY) */}
          <Card className="relative flex w-full flex-col overflow-hidden border-primary/40 bg-card shadow-xl ring-1 ring-primary/15">
            {/* Top accent bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-primary via-emerald-500 to-primary/60" />

            <CardHeader className="space-y-3 pb-6">
              <div className="flex items-center justify-between gap-2">
                <Badge className="bg-primary/15 text-primary hover:bg-primary/20">
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                  {solutionBadge}
                </Badge>
              </div>
              <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
                {solutionTitle}
              </CardTitle>
              {solutionSubtitle && (
                <CardDescription className="text-sm leading-relaxed sm:text-base">
                  {solutionSubtitle}
                </CardDescription>
              )}
            </CardHeader>

            <Separator className="bg-border/60" />

            <CardContent className="flex-1 pt-6">
              <ul className="space-y-5">
                {solutions.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3.5">
                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold leading-snug text-foreground sm:text-base">
                        {item.title}
                      </p>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {item.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Summary & CTA Strip */}
        {(bottomCalloutText || ctaText) && (
          <div className="mt-12 flex w-full flex-col items-center justify-between gap-4 rounded-2xl border border-border/70 bg-muted/40 px-6 py-5 sm:flex-row lg:px-8">
            {bottomCalloutText && (
              <p className="text-center text-sm font-medium text-foreground sm:text-left sm:text-base">
                {bottomCalloutText}
              </p>
            )}

            {ctaText && (
              <Button
                size="lg"
                className="shrink-0 gap-2 rounded-lg shadow-sm"
              >
                <Link href={ctaHref || "#"}>
                  {ctaText}
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Puck Component Configuration
 */
export const ProblemSolutionConfig: ComponentConfig<ProblemSolutionProps> = {
  label: "Problem & Solution",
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
    problemBadge: {
      type: "text",
      label: "Problem Card Tag",
    },
    problemTitle: {
      type: "text",
      label: "Problem Card Title",
    },
    problemSubtitle: {
      type: "textarea",
      label: "Problem Card Subtitle",
    },
    problems: {
      type: "array",
      label: "Pain Points (Left Card)",
      getItemSummary: (item) => item.title || "Pain point",
      arrayFields: {
        title: { type: "text", label: "Title" },
        description: { type: "textarea", label: "Description" },
      },
    },
    solutionBadge: {
      type: "text",
      label: "Solution Card Tag",
    },
    solutionTitle: {
      type: "text",
      label: "Solution Card Title",
    },
    solutionSubtitle: {
      type: "textarea",
      label: "Solution Card Subtitle",
    },
    solutions: {
      type: "array",
      label: "Solutions (Right Card)",
      getItemSummary: (item) => item.title || "Solution point",
      arrayFields: {
        title: { type: "text", label: "Title" },
        description: { type: "textarea", label: "Description" },
      },
    },
    bottomCalloutText: {
      type: "text",
      label: "Bottom Strip Text (Optional)",
    },
    ctaText: {
      type: "text",
      label: "Bottom Button Text (Optional)",
    },
    ctaHref: {
      type: "text",
      label: "Bottom Button Link",
    },
  },
  defaultProps: {
    badgeText: "Why Teams Switch",
    heading: "Stop losing hours to fragmented, manual workflows",
    subheading:
      "Traditional operations rely on disconnected spreadsheets, slow handoffs, and reactive troubleshooting. Here is how we replace friction with clarity.",
    problemBadge: "The Status Quo",
    problemTitle: "Disconnected & Manual Processes",
    problemSubtitle:
      "Legacy tools create bottlenecks that slow down execution and obscure visibility.",
    problems: [
      {
        title: "Siloed data across multiple spreadsheets & tools",
        description:
          "Teams waste hours reconciling conflicting records instead of acting on live insights.",
      },
      {
        title: "Delayed approvals and manual compliance checks",
        description:
          "Critical milestones stall in email threads with zero audit trail or accountability.",
      },
      {
        title: "Unpredictable delivery timelines and hidden costs",
        description:
          "Lack of real-time tracking turns minor operational hiccups into expensive delays.",
      },
      {
        title: "Rigid systems that break as you scale",
        description:
          "Adding new regions, teams, or service lines requires costly custom workarounds.",
      },
    ],
    solutionBadge: "Our Approach",
    solutionTitle: "Unified, Automated & Audit-Ready",
    solutionSubtitle:
      "One centralized command center built for speed, accuracy, and enterprise scale.",
    solutions: [
      {
        title: "Single source of truth with real-time synchronization",
        description:
          "Every stakeholder views live metrics, documents, and status updates in one workspace.",
      },
      {
        title: "Automated verification and instant audit trails",
        description:
          "Built-in validation rules catch errors early and log every approval automatically.",
      },
      {
        title: "Predictable execution with milestone alerts",
        description:
          "Proactive notifications keep projects on schedule before bottlenecks ever form.",
      },
      {
        title: "Modular architecture that grows effortlessly",
        description:
          "Configure new workflows, roles, and regions in minutes without engineering overhead.",
      },
    ],
    bottomCalloutText:
      "Ready to leave manual bottlenecks behind and modernize your workflow?",
    ctaText: "See How It Works",
    ctaHref: "/demo",
  },
  render: (props) => <ProblemSolutionSection {...props} />,
};