"use client";

import Link from "next/link";
import type { ComponentConfig } from "@puckeditor/core";
import { ShieldCheck, FileCheck2, Scale, Mail } from "lucide-react";

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export type ComplianceFooterLink = {
    label: string;
    href: string;
};

export type ComplianceFooterColumn = {
    heading: string;
    links: ComplianceFooterLink[];
};

export interface ComplianceFooterProps {
    brandName?: string;
    tagline?: string;
    badgeText?: string;
    supportEmail?: string;
    disclaimerTitle?: string;
    disclaimerText?: string;
    showDisclaimer?: boolean;
    columns?: ComplianceFooterColumn[];
    legalLinks?: ComplianceFooterLink[];
    copyrightText?: string;
    isEditorPreview?: boolean;
}

function FooterNavLink({
                           href,
                           label,
                           isEditorPreview,
                           className = "",
                       }: {
    href: string;
    label: string;
    isEditorPreview: boolean;
    className?: string;
}) {
    if (isEditorPreview) {
        return (
            <span
                className={`text-muted-foreground hover:text-foreground cursor-default transition-colors ${className}`}
            >
        {label}
      </span>
        );
    }

    return (
        <Link
            href={href || "#"}
            className={`text-muted-foreground hover:text-foreground transition-colors ${className}`}
        >
            {label}
        </Link>
    );
}

export function ComplianceFooter({
                                     brandName = "Compliance Desk",
                                     tagline = "Structured registration workflows, clear document checklists, and transparent order audit trails.",
                                     badgeText = "Compliance & Audit Ready",
                                     supportEmail = "compliance@example.com",
                                     disclaimerTitle = "Regulatory & Filing Notice",
                                     disclaimerText = "Processing timelines and government approvals depend on statutory authorities and completeness of submitted documents. Order status history and payment records remain available in your account.",
                                     showDisclaimer = true,
                                     columns = [
                                         {
                                             heading: "Registrations",
                                             links: [
                                                 { label: "GST Registration", href: "/services/gst-registration" },
                                                 { label: "MSME / Udyam", href: "/services/msme-udyam" },
                                                 { label: "FSSAI License", href: "/services/fssai-license" },
                                             ],
                                         },
                                         {
                                             heading: "Compliance & Orders",
                                             links: [
                                                 { label: "Browse Categories", href: "/categories" },
                                                 { label: "Browse Services", href: "/services" },
                                                 { label: "Track My Orders", href: "/orders" },
                                             ],
                                         },
                                     ],
                                     legalLinks = [
                                         { label: "Terms of Service", href: "/terms" },
                                         { label: "Privacy Policy", href: "/privacy" },
                                         { label: "Refund & Cancellation", href: "/refund-policy" },
                                     ],
                                     copyrightText = "All rights reserved.",
                                     isEditorPreview = false,
                                 }: ComplianceFooterProps) {
    const year = new Date().getFullYear();

    return (
        <footer className="border-border/70 bg-card w-full border-t">
            <div className="mx-auto w-full px-4 py-10 sm:px-6 lg:px-10 xl:px-12">
                {/* Top Grid: Brand + Columns */}
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    {/* Brand & Contact */}
                    <div className="space-y-4 lg:col-span-5">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="bg-primary/10 text-primary flex h-9 w-9 items-center justify-center rounded-xl">
                                <ShieldCheck className="h-5 w-5" />
                            </div>
                            <span className="text-foreground text-lg font-bold tracking-tight">
                {brandName}
              </span>
                            {badgeText && (
                                <Badge variant="secondary" className="gap-1 text-xs">
                                    <FileCheck2 className="h-3 w-3" />
                                    <span>{badgeText}</span>
                                </Badge>
                            )}
                        </div>

                        {tagline && (
                            <p className="text-muted-foreground max-w-xl text-sm leading-relaxed">
                                {tagline}
                            </p>
                        )}

                        {supportEmail && (
                            <div className="text-muted-foreground flex items-center gap-2 text-xs sm:text-sm">
                                <Mail className="text-primary h-4 w-4 shrink-0" />
                                {isEditorPreview ? (
                                    <span>{supportEmail}</span>
                                ) : (
                                    <a
                                        href={`mailto:${supportEmail}`}
                                        className="hover:text-foreground transition-colors"
                                    >
                                        {supportEmail}
                                    </a>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Link Columns */}
                    {columns && columns.length > 0 && (
                        <div className="grid w-full grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
                            {columns.map((col, colIdx) => (
                                <div key={colIdx} className="space-y-3">
                                    <h3 className="text-foreground text-xs font-semibold tracking-wider uppercase">
                                        {col.heading}
                                    </h3>
                                    <ul className="space-y-2 text-sm">
                                        {(col.links ?? []).map((link, linkIdx) => (
                                            <li key={linkIdx}>
                                                <FooterNavLink
                                                    href={link.href}
                                                    label={link.label}
                                                    isEditorPreview={isEditorPreview}
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Compliance Disclaimer Card */}
                {showDisclaimer && (disclaimerTitle || disclaimerText) && (
                    <Card className="border-border/60 bg-muted/35 mt-8 w-full">
                        <CardHeader className="pb-1.5">
                            <CardTitle className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase">
                                <Scale className="text-primary h-3.5 w-3.5" />
                                <span>{disclaimerTitle}</span>
                            </CardTitle>
                        </CardHeader>
                        {disclaimerText && (
                            <CardContent>
                                <CardDescription className="text-xs leading-relaxed">
                                    {disclaimerText}
                                </CardDescription>
                            </CardContent>
                        )}
                    </Card>
                )}

                <Separator className="my-6" />

                {/* Bottom Bar */}
                <div className="flex flex-col items-start justify-between gap-4 text-xs sm:flex-row sm:items-center">
                    <p className="text-muted-foreground">
                        © {year} {brandName}. {copyrightText}
                    </p>

                    {legalLinks && legalLinks.length > 0 && (
                        <nav
                            aria-label="Legal links"
                            className="flex flex-wrap items-center gap-4"
                        >
                            {legalLinks.map((item, idx) => (
                                <FooterNavLink
                                    key={idx}
                                    href={item.href}
                                    label={item.label}
                                    isEditorPreview={isEditorPreview}
                                />
                            ))}
                        </nav>
                    )}
                </div>
            </div>
        </footer>
    );
}

export const ComplianceFooterBlock: ComponentConfig<ComplianceFooterProps> = {
    label: "Compliance Footer",
    fields: {
        brandName: {
            type: "text",
            label: "Brand / Desk Name",
        },
        badgeText: {
            type: "text",
            label: "Compliance Badge",
        },
        tagline: {
            type: "textarea",
            label: "Tagline",
        },
        supportEmail: {
            type: "text",
            label: "Support Email",
        },
        columns: {
            type: "array",
            label: "Footer Columns",
            arrayFields: {
                heading: { type: "text", label: "Column Heading" },
                links: {
                    type: "array",
                    label: "Links",
                    arrayFields: {
                        label: { type: "text", label: "Link Label" },
                        href: { type: "text", label: "URL Path" },
                    },
                    defaultItemProps: {
                        label: "Service Page",
                        href: "/services",
                    },
                },
            },
            defaultItemProps: {
                heading: "Resources",
                links: [{ label: "Browse Services", href: "/services" }],
            },
        },
        showDisclaimer: {
            type: "radio",
            label: "Compliance Notice",
            options: [
                { label: "Show", value: true },
                { label: "Hide", value: false },
            ],
        },
        disclaimerTitle: {
            type: "text",
            label: "Notice Heading",
        },
        disclaimerText: {
            type: "textarea",
            label: "Notice Text",
        },
        legalLinks: {
            type: "array",
            label: "Legal Links",
            arrayFields: {
                label: { type: "text", label: "Label" },
                href: { type: "text", label: "URL Path" },
            },
            defaultItemProps: {
                label: "Privacy Policy",
                href: "/privacy",
            },
        },
        copyrightText: {
            type: "text",
            label: "Copyright Suffix",
        },
    },
    defaultProps: {
        brandName: "Compliance Desk",
        badgeText: "Compliance & Audit Ready",
        tagline:
            "Structured registration workflows, clear document checklists, and transparent order audit trails.",
        supportEmail: "compliance@example.com",
        showDisclaimer: true,
        disclaimerTitle: "Regulatory & Filing Notice",
        disclaimerText:
            "Processing timelines and government approvals depend on statutory authorities and completeness of submitted documents. Order status history and payment records remain available in your account.",
        columns: [
            {
                heading: "Registrations",
                links: [
                    { label: "GST Registration", href: "/services/gst-registration" },
                    { label: "MSME / Udyam", href: "/services/msme-udyam" },
                    { label: "FSSAI License", href: "/services/fssai-license" },
                ],
            },
            {
                heading: "Compliance & Orders",
                links: [
                    { label: "Browse Categories", href: "/categories" },
                    { label: "Browse Services", href: "/services" },
                    { label: "Track My Orders", href: "/orders" },
                ],
            },
        ],
        legalLinks: [
            { label: "Terms of Service", href: "/terms" },
            { label: "Privacy Policy", href: "/privacy" },
            { label: "Refund & Cancellation", href: "/refund-policy" },
        ],
        copyrightText: "All rights reserved.",
    },
    render: ({ puck, ...props }) => (
        <ComplianceFooter {...props} isEditorPreview={puck.isEditing} />
    ),
};