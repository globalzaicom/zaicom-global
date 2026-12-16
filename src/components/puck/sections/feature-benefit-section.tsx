"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { ComponentConfig } from "@puckeditor/core";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Check,
  Clock,
  Cpu,
  Database,
  FileCheck2,
  Globe,
  Layers,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  Zap,
  type LucideIcon,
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

export type FeatureIconName =
  | "zap"
  | "shield"
  | "workflow"
  | "chart"
  | "lock"
  | "globe"
  | "layers"
  | "clock"
  | "users"
  | "cpu"
  | "database"
  | "fileCheck"
  | "rocket"
  | "activity";

const ICON_MAP: Record<FeatureIconName, LucideIcon> = {
  zap: Zap,
  shield: ShieldCheck,
  workflow: Workflow,
  chart: BarChart3,
  lock: Lock,
  globe: Globe,
  layers: Layers,
  clock: Clock,
  users: Users,
  cpu: Cpu,
  database: Database,
  fileCheck: FileCheck2,
  rocket: Rocket,
  activity: Activity,
};

export interface FeatureBenefitItem {
  icon: FeatureIconName;
  category?: string;
  title: string;
  outcomeBadge?: string;
  description: string;
  benefitPoints: string[];
  highlighted?: boolean;
}

export interface FeaturesBenefitsProps {
  badgeText: string;
  heading: string;
  subheading: string;
  columns: "2" | "3" | "4";
  showCategoryFilter: boolean;
  items: FeatureBenefitItem[];
  ctaText?: string;
  ctaHref?: string;
}

export function FeaturesBenefitsSection({
  badgeText,
  heading,
  subheading,
  columns = "3",
  showCategoryFilter = true,
  items = [],
  ctaText,
  ctaHref,
}: FeaturesBenefitsProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = React.useMemo(() => {
    const unique = Array.from(
      new Set(
        items
          .map((item) => item.category?.trim())
          .filter((c): c is string => Boolean(c))
      )
    );
    return ["All", ...unique];
  }, [items]);

  const filteredItems =
    selectedCategory === "All"
      ? items
      : items.filter(
          (item) => item.category?.trim() === selectedCategory
        );

  const gridColsClass =
    columns === "2"
      ? "grid-cols-1 md:grid-cols-2"
      : columns === "4"
      ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
      : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3";

  return (
    <section
      aria-label="Features and benefits breakdown"
      className="relative w-full overflow-hidden bg-background py-20 lg:py-28"
    >
      {/* Subtle ambient background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute right-0 top-12 h-[28rem] w-[28rem] rounded-full bg-primary/8 blur-3xl" />
        <div className="absolute bottom-12 left-0 h-[24rem] w-[24rem] rounded-full bg-secondary/20 blur-3xl" />
      </div>

      <div className="w-full px-4 sm:px-8 lg:px-16 xl:px-24">
        {/* Header Block */}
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

          {ctaText && (
            <div className="shrink-0">
              <Button
                size="lg"
                variant="outline"
                className="gap-2 rounded-lg"
              >
                <Link href={ctaHref || "#"}>
                  {ctaText}
                </Link>
              </Button>
            </div>
          )}
        </div>

        {/* Optional Category Filter Pills */}
        {showCategoryFilter && categories.length > 2 && (
          <div
            role="tablist"
            aria-label="Filter features by category"
            className="mt-10 flex w-full flex-wrap items-center gap-2"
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

        {/* Feature & Benefit Cards Grid */}
        <div
          className={`mt-10 grid w-full items-stretch gap-6 lg:gap-8 ${gridColsClass}`}
        >
          {filteredItems.map((item, idx) => {
            const IconComponent = ICON_MAP[item.icon] ?? Zap;

            return (
              <Card
                key={idx}
                className={`group relative flex w-full flex-col justify-between overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                  item.highlighted
                    ? "border-primary/50 bg-card shadow-md ring-1 ring-primary/15"
                    : "border-border/70 bg-card/90 shadow-xs hover:border-primary/35"
                }`}
              >
                {/* Top subtle gradient accent */}
                <div
                  className={`h-1 w-full transition-opacity duration-300 ${
                    item.highlighted
                      ? "bg-gradient-to-r from-primary via-emerald-500 to-primary/60 opacity-100"
                      : "bg-gradient-to-r from-primary/60 to-transparent opacity-0 group-hover:opacity-100"
                  }`}
                />

                <div>
                  <CardHeader className="space-y-4 pb-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground">
                        <IconComponent className="h-6 w-6" />
                      </div>

                      {item.outcomeBadge && (
                        <Badge
                          variant={item.highlighted ? "default" : "secondary"}
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                        >
                          {item.outcomeBadge}
                        </Badge>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {item.category && (
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                          {item.category}
                        </p>
                      )}
                      <CardTitle className="text-xl font-bold tracking-tight text-foreground">
                        {item.title}
                      </CardTitle>
                      <CardDescription className="text-sm leading-relaxed">
                        {item.description}
                      </CardDescription>
                    </div>
                  </CardHeader>

                  {/* Outcome & Benefit Breakdown */}
                  {item.benefitPoints && item.benefitPoints.length > 0 && (
                    <CardContent className="pt-2">
                      <div className="rounded-xl border border-border/60 bg-muted/35 p-4">
                        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                          Key Benefits
                        </p>
                        <ul className="space-y-2.5">
                          {item.benefitPoints.map((point, pIdx) => (
                            <li
                              key={pIdx}
                              className="flex items-start gap-2.5 text-sm leading-snug text-foreground"
                            >
                              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                <Check className="h-3 w-3 stroke-[2.5]" />
                              </span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  )}
                </div>

                <CardFooter className="pt-4">
                  <div className="flex w-full items-center justify-between border-t border-border/50 pt-3 text-xs font-medium text-muted-foreground">
                    <span>Built for production scale</span>
                    <span className="inline-flex items-center gap-1 text-primary opacity-80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:opacity-100">
                      Included
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * Puck Component Configuration
 */
export const FeaturesBenefitsConfig: ComponentConfig<FeaturesBenefitsProps> = {
  label: "Features & Benefits",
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
    columns: {
      type: "radio",
      label: "Grid Columns (Desktop)",
      options: [
        { label: "2 Columns", value: "2" },
        { label: "3 Columns", value: "3" },
        { label: "4 Columns", value: "4" },
      ],
    },
    showCategoryFilter: {
      type: "radio",
      label: "Show Category Filter Tabs",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    items: {
      type: "array",
      label: "Features & Benefits",
      getItemSummary: (item) => item.title || "Feature item",
      arrayFields: {
        icon: {
          type: "select",
          label: "Icon",
          options: [
            { label: "Zap (Speed / Automation)", value: "zap" },
            { label: "Shield Check (Trust / Compliance)", value: "shield" },
            { label: "Workflow (Processes)", value: "workflow" },
            { label: "Bar Chart (Analytics)", value: "chart" },
            { label: "Lock (Security)", value: "lock" },
            { label: "Globe (Global Reach)", value: "globe" },
            { label: "Layers (Architecture)", value: "layers" },
            { label: "Clock (Time Savings)", value: "clock" },
            { label: "Users (Collaboration)", value: "users" },
            { label: "CPU (Performance)", value: "cpu" },
            { label: "Database (Storage / Data)", value: "database" },
            { label: "File Check (Verification)", value: "fileCheck" },
            { label: "Rocket (Launch / Growth)", value: "rocket" },
            { label: "Activity (Real-time Monitoring)", value: "activity" },
          ],
        },
        category: {
          type: "text",
          label: "Category Tab Label (Optional)",
        },
        outcomeBadge: {
          type: "text",
          label: "Outcome Tag (e.g. 3x Faster)",
        },
        title: {
          type: "text",
          label: "Feature Title",
        },
        description: {
          type: "textarea",
          label: "Feature Summary",
        },
        benefitPoints: {
          type: "array",
          label: "Benefit Bullet Points",
          getItemSummary: (point) =>
            typeof point === "string" ? point : "Benefit",
          arrayFields: {
            // Note: Puck array items work cleanly as objects; mapped below if string
          },
        },
        highlighted: {
          type: "radio",
          label: "Highlight Card",
          options: [
            { label: "Standard", value: false },
            { label: "Featured Highlight", value: true },
          ],
        },
      },
    },
    ctaText: {
      type: "text",
      label: "Header CTA Button Text (Optional)",
    },
    ctaHref: {
      type: "text",
      label: "Header CTA Button Link",
    },
  },
  defaultProps: {
    badgeText: "Capabilities & Outcomes",
    heading: "Everything you need to execute faster with zero blind spots",
    subheading:
      "Every capability is engineered around measurable business outcomes—cutting manual effort, improving accuracy, and scaling smoothly across teams.",
    columns: "3",
    showCategoryFilter: true,
    items: [
      {
        icon: "workflow",
        category: "Operations",
        outcomeBadge: "Up to 65% less manual work",
        title: "Automated Multi-Step Workflows",
        description:
          "Orchestrate approvals, notifications, and handoffs automatically across departments without chasing status updates.",
        benefitPoints: [
          "Eliminate repetitive copy-paste and status follow-ups",
          "Enforce consistent rules across every team and location",
          "Cut turnaround times from days to minutes",
        ],
        highlighted: false,
      },
      {
        icon: "shield",
        category: "Governance",
        outcomeBadge: "100% Audit Trail",
        title: "Built-In Compliance & Verification",
        description:
          "Validate records at entry and maintain tamper-evident logs for every action, approval, and document revision.",
        benefitPoints: [
          "Pass audits faster with instant exportable history",
          "Catch missing or invalid data before it causes rework",
          "Protect sensitive records with role-based permissions",
        ],
        highlighted: true,
      },
      {
        icon: "chart",
        category: "Insights",
        outcomeBadge: "Real-Time Visibility",
        title: "Live Performance & Bottleneck Analytics",
        description:
          "Track throughput, cycle times, and team capacity on a single live dashboard instead of waiting for end-of-month reports.",
        benefitPoints: [
          "Spot slowdowns early and rebalance workloads proactively",
          "Make decisions backed by live operational metrics",
          "Share clear progress summaries with leadership",
        ],
        highlighted: false,
      },
      {
        icon: "layers",
        category: "Operations",
        outcomeBadge: "Modular Scale",
        title: "Configurable Templates & Catalogs",
        description:
          "Adapt workflows, service categories, and intake forms to match evolving business lines without rewriting core logic.",
        benefitPoints: [
          "Launch new offerings or regions in a fraction of the time",
          "Keep complex multi-tier structures organized and clean",
          "Reduce custom engineering maintenance overhead",
        ],
        highlighted: false,
      },
      {
        icon: "users",
        category: "Governance",
        outcomeBadge: "Aligned Teams",
        title: "Shared Workspace & Clear Ownership",
        description:
          "Give internal specialists, partners, and stakeholders one clear place to collaborate with explicit task ownership.",
        benefitPoints: [
          "Stop critical tasks from slipping through the cracks",
          "Onboard new team members with structured playbooks",
          "Keep client and partner communications in context",
        ],
        highlighted: false,
      },
      {
        icon: "activity",
        category: "Insights",
        outcomeBadge: "99.99% Reliability",
        title: "Resilient, High-Availability Delivery",
        description:
          "Engineered for uninterrupted availability, fast response times, and predictable performance under peak demand.",
        benefitPoints: [
          "Keep mission-critical operations running 24/7",
          "Handle traffic spikes smoothly without degradation",
          "Build long-term customer confidence with dependable uptime",
        ],
        highlighted: false,
      },
    ],
    ctaText: "Explore Full Platform",
    ctaHref: "/features",
  },
  render: (props) => {
    // Normalize benefitPoints in case Puck edits them as strings or objects
    const normalizedItems = (props.items || []).map((item) => ({
      ...item,
      benefitPoints: Array.isArray(item.benefitPoints)
        ? item.benefitPoints.map((bp: unknown) =>
            typeof bp === "string"
              ? bp
              : typeof bp === "object" && bp !== null && "text" in bp
              ? String((bp as { text: unknown }).text)
              : String(bp)
          )
        : [],
    }));

    return <FeaturesBenefitsSection {...props} items={normalizedItems} />;
  },
};