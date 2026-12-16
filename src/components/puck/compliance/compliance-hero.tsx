"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { ComponentConfig } from "@puckeditor/core";
import {
    ShieldCheck,
    ArrowRight,
    FileCheck2,
    AlertCircle,
    Sparkles,
} from "lucide-react";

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
    slug: string;
    badgeText?: string;
    fallbackHeadline?: string;
    fallbackSubheadline?: string;
    showPrimaryCta?: boolean;
    primaryCtaLabel?: string;
    primaryCtaHref?: string;
    showSecondaryCta?: boolean;
    secondaryCtaLabel?: string;
    secondaryCtaHref?: string;
    highlights?: { text: string }[];
    showStatusBadge?: boolean;
    isEditorPreview?: boolean;
}

export function ComplianceHero({
                                   slug,
                                   badgeText = "Registration & Compliance",
                                   fallbackHeadline = "Register & Stay Compliant",
                                   fallbackSubheadline = "Submit required documents once, track every filing milestone from order placement to completion, and keep clear audit records.",
                                   showPrimaryCta = true,
                                   primaryCtaLabel = "Start Registration",
                                   primaryCtaHref,
                                   showSecondaryCta = true,
                                   secondaryCtaLabel = "View Document Checklist",
                                   secondaryCtaHref = "#documents",
                                   highlights = [
                                       { text: "Clear document requirements" },
                                       { text: "Transparent pricing snapshot" },
                                       { text: "Full order status history" },
                                   ],
                                   showStatusBadge = true,
                                   isEditorPreview = false,
                               }: ComplianceHeroProps) {
    const trpc = useTRPC();
    const cleanSlug = slug.trim();

    const { data, isLoading, isError, refetch } = useQuery({
        ...trpc.public.service.getServiceBySlug.queryOptions(cleanSlug),
        enabled: cleanSlug.length > 0,
    });

    const service = data as ServiceBySlugPayload | null | undefined;
    const resolvedPrimaryHref =
        primaryCtaHref?.trim() ||
        (service?.slug ? `/services/${service.slug}/checkout` : "#pricing");

    const hasVisibleCta =
        (showPrimaryCta && Boolean(primaryCtaLabel)) ||
        (showSecondaryCta && Boolean(secondaryCtaLabel));

    if (!cleanSlug) {
        return (
            <section className="border-border bg-muted/30 w-full border-y px-4 py-12 sm:px-6 lg:px-10 xl:px-12">
                <div className="border-border rounded-2xl border border-dashed p-10 text-center">
                    <p className="text-foreground text-base font-semibold">
                        Compliance Hero Block
                    </p>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Enter a <strong>Service Slug</strong> in the Puck inspector to load
                        live service details.
                    </p>
                </div>
            </section>
        );
    }

    if (isLoading) {
        return (
            <section className="border-border/70 bg-card w-full border-b px-4 py-12 sm:px-6 lg:px-10 xl:px-12">
                <div className="animate-pulse space-y-4">
                    <div className="bg-muted h-6 w-36 rounded-full" />
                    <div className="bg-muted h-12 w-3/4 max-w-3xl rounded-lg" />
                    <div className="bg-muted/80 h-5 w-full max-w-3xl rounded" />
                    <div className="bg-muted/70 h-5 w-4/5 max-w-2xl rounded" />
                    <div className="flex gap-3 pt-2">
                        <div className="bg-muted h-11 w-44 rounded-md" />
                        <div className="bg-muted/70 h-11 w-44 rounded-md" />
                    </div>
                </div>
            </section>
        );
    }

    if (isError) {
        return (
            <section className="border-destructive/30 bg-destructive/5 w-full border-y px-4 py-12 sm:px-6 lg:px-10 xl:px-12">
                <div className="flex flex-col items-center justify-center text-center">
                    <div className="bg-destructive/10 text-destructive flex h-11 w-11 items-center justify-center rounded-full">
                        <AlertCircle className="h-5 w-5" />
                    </div>
                    <h2 className="text-foreground mt-3 text-lg font-semibold">
                        Failed to load service details
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Could not fetch service details for slug &ldquo;{cleanSlug}&rdquo;.
                    </p>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void refetch()}
                        className="mt-4"
                    >
                        Try again
                    </Button>
                </div>
            </section>
        );
    }

    if (!service) {
        return (
            <section className="border-border bg-muted/20 w-full border-y px-4 py-12 sm:px-6 lg:px-10 xl:px-12">
                <div className="text-center">
                    <h2 className="text-foreground text-lg font-semibold">
                        Service not found
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                        No service matched slug &ldquo;{cleanSlug}&rdquo;.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="border-border/70 bg-card relative w-full overflow-hidden border-b px-4 py-12 sm:px-6 lg:px-10 xl:px-12 md:py-16">
            <div className="from-primary/10 via-primary/5 pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b to-transparent" />

            <div className="relative w-full space-y-6">
                <div className="flex flex-wrap items-center gap-2">
                    {badgeText && (
                        <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs">
                            <ShieldCheck className="text-primary h-3.5 w-3.5" />
                            <span>{badgeText}</span>
                        </Badge>
                    )}

                    {showStatusBadge && (
                        <Badge
                            variant={service.isActive ? "default" : "outline"}
                            className="gap-1 text-xs"
                        >
                            <Sparkles className="h-3 w-3" />
                            <span>{service.isActive ? "Active Service" : "Inactive"}</span>
                        </Badge>
                    )}

                    <span className="text-muted-foreground font-mono text-xs">
            /{service.slug}
          </span>
                </div>

                <h1 className="text-foreground max-w-4xl text-3xl font-bold tracking-tight sm:text-5xl">
                    {service.name || fallbackHeadline}
                </h1>

                <p className="text-muted-foreground max-w-3xl text-base leading-relaxed sm:text-lg">
                    {service.description ?? fallbackSubheadline}
                </p>

                {hasVisibleCta && (
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                        {showPrimaryCta &&
                            primaryCtaLabel &&
                            (isEditorPreview || !service.isActive ? (
                                <Button
                                    type="button"
                                    size="lg"
                                    disabled={!service.isActive}
                                    className="gap-2"
                                >
                                    <span>{primaryCtaLabel}</span>
                                    <ArrowRight className="h-4 w-4" />
                                </Button>
                            ) : (
                                <Link
                                    href={resolvedPrimaryHref}
                                    className={cn(buttonVariants({ size: "lg" }), "gap-2")}
                                >
                                    <span>{primaryCtaLabel}</span>
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            ))}

                        {showSecondaryCta &&
                            secondaryCtaLabel &&
                            (isEditorPreview ? (
                                <Button type="button" variant="outline" size="lg">
                                    {secondaryCtaLabel}
                                </Button>
                            ) : (
                                <Link
                                    href={secondaryCtaHref || "#documents"}
                                    className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
                                >
                                    {secondaryCtaLabel}
                                </Link>
                            ))}
                    </div>
                )}

                {highlights && highlights.length > 0 && (
                    <ul className="border-border/60 grid w-full grid-cols-1 gap-3 border-t pt-6 sm:grid-cols-2 lg:grid-cols-3">
                        {highlights.map((item, idx) => (
                            <li
                                key={idx}
                                className="text-muted-foreground flex items-center gap-2 text-sm"
                            >
                                <FileCheck2 className="text-primary h-4 w-4 shrink-0" />
                                <span>{item.text}</span>
                            </li>
                        ))}
                    </ul>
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
            label: "Service Slug",
        },
        badgeText: {
            type: "text",
            label: "Badge Text",
        },
        showStatusBadge: {
            type: "radio",
            label: "Active Status Badge",
            options: [
                { label: "Show", value: true },
                { label: "Hide", value: false },
            ],
        },
        fallbackHeadline: {
            type: "text",
            label: "Fallback Headline",
        },
        fallbackSubheadline: {
            type: "textarea",
            label: "Fallback Subheadline",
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
        highlights: {
            type: "array",
            label: "Key Highlights",
            arrayFields: {
                text: { type: "text", label: "Highlight" },
            },
            defaultItemProps: {
                text: "End-to-end filing support",
            },
        },
    },
    defaultProps: {
        slug: "",
        badgeText: "Registration & Compliance",
        showStatusBadge: true,
        fallbackHeadline: "Register & Stay Compliant",
        fallbackSubheadline:
            "Submit required documents once, track every filing milestone from order placement to completion, and keep clear audit records.",
        showPrimaryCta: true,
        primaryCtaLabel: "Start Registration",
        primaryCtaHref: "",
        showSecondaryCta: true,
        secondaryCtaLabel: "View Document Checklist",
        secondaryCtaHref: "#documents",
        highlights: [
            { text: "Clear document requirements" },
            { text: "Transparent pricing snapshot" },
            { text: "Full order status history" },
        ],
    },
    render: ({ puck, ...props }) => (
        <ComplianceHero {...props} isEditorPreview={puck.isEditing} />
    ),
};