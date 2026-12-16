"use client";

import Link from "next/link";
import type { ComponentConfig } from "@puckeditor/core";
import { ShieldCheck, ArrowRight, FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export type ComplianceHeroProps = {
    badgeText: string;
    headline: string;
    subheadline: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
    highlights: { text: string }[];
    isEditorPreview?: boolean;
};

export function ComplianceHero({
                                   badgeText,
                                   headline,
                                   subheadline,
                                   primaryCtaLabel,
                                   primaryCtaHref,
                                   secondaryCtaLabel,
                                   secondaryCtaHref,
                                   highlights,
                                   isEditorPreview = false,
                               }: ComplianceHeroProps) {
    return (
        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="border-border/70 bg-card rounded-3xl border p-8 shadow-xs md:p-12">
                <div className="max-w-3xl space-y-5">
                    {badgeText && (
                        <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>{badgeText}</span>
                        </Badge>
                    )}

                    <h1 className="text-foreground text-3xl font-bold tracking-tight sm:text-5xl">
                        {headline}
                    </h1>

                    <p className="text-muted-foreground text-base leading-relaxed sm:text-lg">
                        {subheadline}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                        {isEditorPreview ? (
                            <Button type="button" size="lg" className="gap-2">
                                <span>{primaryCtaLabel}</span>
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        ) : (
                            <Button size="lg" className="gap-2">
                                <Link href={primaryCtaHref || "#checklist"}>
                                    <span>{primaryCtaLabel}</span>
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            </Button>
                        )}

                        {secondaryCtaLabel &&
                            (isEditorPreview ? (
                                <Button type="button" variant="outline" size="lg">
                                    {secondaryCtaLabel}
                                </Button>
                            ) : (
                                <Button  variant="outline" size="lg">
                                    <Link href={secondaryCtaHref || "#process"}>
                                        {secondaryCtaLabel}
                                    </Link>
                                </Button>
                            ))}
                    </div>

                    {highlights.length > 0 && (
                        <ul className="border-border/60 grid grid-cols-1 gap-3 border-t pt-6 sm:grid-cols-3">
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
            </div>
        </section>
    );
}

export const ComplianceHeroBlock: ComponentConfig<ComplianceHeroProps> = {
    label: "Compliance Hero",
    fields: {
        badgeText: { type: "text", label: "Badge Text" },
        headline: { type: "text", label: "Headline" },
        subheadline: { type: "textarea", label: "Subheadline" },
        primaryCtaLabel: { type: "text", label: "Primary Button Text" },
        primaryCtaHref: { type: "text", label: "Primary Button Link" },
        secondaryCtaLabel: { type: "text", label: "Secondary Button Text" },
        secondaryCtaHref: { type: "text", label: "Secondary Button Link" },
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
        badgeText: "Registration & Compliance Desk",
        headline: "Register & Stay Compliant Without the Paperwork Headache",
        subheadline:
            "Submit required documents once, track every filing milestone from order placement to completion, and keep clear audit records.",
        primaryCtaLabel: "Start Registration",
        primaryCtaHref: "#pricing",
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