"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { ComponentConfig } from "@puckeditor/core";
import {
    Check,
    ArrowRight,
    Receipt,
    ShieldCheck,
    Sparkles,
} from "lucide-react";

import { useTRPC } from "@/trpc/client";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

type CommType = "PERCENTAGE" | "FIXED";

type DecimalLike =
    | number
    | string
    | { toNumber?: () => number; toString?: () => string };

export interface CurrentPricePayload {
    id: string;
    createdAt: Date | string;
    updatedAt: Date | string;
    serviceId: string;
    amount: DecimalLike;
    commType: CommType;
    commValue: DecimalLike;
    finalPrice: DecimalLike;
    gstRate: DecimalLike;
    isActive: boolean;
}

export interface ServicePricingCardProps {
    serviceId: string;
    badgeText?: string;
    title?: string;
    subtitle?: string;
    currencySymbol?: string;
    showCta?: boolean;
    ctaLabel?: string;
    ctaHref?: string;
    showBreakdown?: boolean;
    showCommissionBadge?: boolean;
    features?: { label: string }[];
    isEditorPreview?: boolean;
}

function toNumber(value: DecimalLike | undefined | null): number {
    if (value === undefined || value === null) return 0;
    if (typeof value === "number") return Number.isNaN(value) ? 0 : value;
    const raw =
        typeof value === "object" && typeof value.toNumber === "function"
            ? value.toNumber()
            : typeof value === "object" && typeof value.toString === "function"
                ? value.toString()
                : String(value);
    const num = Number(raw);
    return Number.isNaN(num) ? 0 : num;
}

function formatMoney(value: DecimalLike | undefined | null): string {
    if (value === undefined || value === null) return "0.00";
    const raw =
        typeof value === "object" && typeof value.toString === "function"
            ? value.toString()
            : String(value);
    const num = Number(raw);
    if (Number.isNaN(num)) return raw;
    return num.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function computeCommissionDisplay(
    price: CurrentPricePayload,
    currencySymbol: string
): string {
    const commVal = toNumber(price.commValue);
    if (price.commType === "PERCENTAGE") {
        return `${commVal}%`;
    }
    return `${currencySymbol}${formatMoney(price.commValue)}`;
}

export function ServicePricingCard({
    serviceId,
    badgeText = "Active Plan",
    title = "Service Pricing",
    subtitle = "Transparent pricing with active rate snapshot.",
    currencySymbol = "₹",
    showCta = true,
    ctaLabel = "Continue to Application",
    ctaHref,
    showBreakdown = true,
    showCommissionBadge = true,
    features = [
        { label: "End-to-end compliance & filing support" },
        { label: "Document verification before submission" },
        { label: "Real-time order status & audit history" },
    ],
    isEditorPreview = false,
}: ServicePricingCardProps) {
    const trpc = useTRPC();
    const cleanServiceId = serviceId.trim();

    const { data, isLoading, isError, refetch } = useQuery({
        ...trpc.public.price.getCurrentPrice.queryOptions(cleanServiceId),
        enabled: cleanServiceId.length > 0,
    });

    const price = data as CurrentPricePayload | null | undefined;
    const targetHref = ctaHref?.trim() || `/services/${cleanServiceId}/checkout`;

    if (!cleanServiceId) {
        return (
            <section className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
                <Card className="border-dashed">
                    <CardHeader className="text-center">
                        <CardTitle className="text-lg">Service Pricing Card</CardTitle>
                        <CardDescription>
                            Set a <strong>Service ID</strong> in the Puck inspector to load the
                            current price.
                        </CardDescription>
                    </CardHeader>
                </Card>
            </section>
        );
    }

    if (isLoading) {
        return (
            <section className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
                <Card className="animate-pulse overflow-hidden">
                    <CardHeader className="space-y-3">
                        <div className="bg-muted h-5 w-24 rounded-full" />
                        <div className="bg-muted h-7 w-1/2 rounded-md" />
                        <div className="bg-muted h-4 w-3/4 rounded" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="bg-muted/70 h-24 w-full rounded-2xl" />
                        <div className="bg-muted/50 h-28 w-full rounded-xl" />
                    </CardContent>
                    <CardFooter>
                        <div className="bg-muted h-10 w-full rounded-md" />
                    </CardFooter>
                </Card>
            </section>
        );
    }

    if (isError) {
        return (
            <section className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
                <Card className="border-destructive/30 bg-destructive/5">
                    <CardHeader className="text-center">
                        <CardTitle className="text-destructive text-lg">
                            Unable to load pricing
                        </CardTitle>
                        <CardDescription>
                            There was an issue fetching the current price for this service.
                        </CardDescription>
                    </CardHeader>
                    <CardFooter className="justify-center">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void refetch()}
                        >
                            Try again
                        </Button>
                    </CardFooter>
                </Card>
            </section>
        );
    }

    if (!price) {
        return (
            <section className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
                <Card className="border-border/70 bg-muted/20">
                    <CardHeader className="text-center">
                        <CardTitle className="text-lg">{title}</CardTitle>
                        <CardDescription>
                            No active price is currently published for this service.
                        </CardDescription>
                    </CardHeader>
                </Card>
            </section>
        );
    }

    const baseFinalPrice = toNumber(price.finalPrice);
    const gstRate = toNumber(price.gstRate);
    const gstAmount = (baseFinalPrice * gstRate) / 100;
    const totalWithGst = baseFinalPrice + gstAmount;

    return (
        <section className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
            <Card className="border-primary/25 relative overflow-hidden shadow-md">
                <div className="from-primary/10 via-primary/5 pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b to-transparent" />

                <CardHeader className="relative space-y-2 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        {badgeText && (
                            <Badge variant="secondary" className="gap-1.5 font-medium">
                                <Sparkles className="text-primary h-3.5 w-3.5" />
                                <span>{badgeText}</span>
                            </Badge>
                        )}

                        <Badge
                            variant={price.isActive ? "default" : "outline"}
                            className="text-xs"
                        >
                            {price.isActive ? "Active Rate" : "Archived Rate"}
                        </Badge>
                    </div>

                    <CardTitle className="pt-1 text-2xl font-bold tracking-tight">
                        {title}
                    </CardTitle>
                    {subtitle && (
                        <CardDescription className="text-sm">{subtitle}</CardDescription>
                    )}
                </CardHeader>

                <CardContent className="relative space-y-6">
                    {/* Primary Price Callout */}
                    <div className="border-border/70 bg-muted/40 flex flex-col justify-between gap-3 rounded-2xl border p-5 sm:flex-row sm:items-end">
                        <div>
                            <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                                Total Payable (incl. {gstRate}% GST)
                            </p>
                            <div className="mt-1 flex items-baseline gap-1">
                                <span className="text-muted-foreground text-xl font-semibold">
                                    {currencySymbol}
                                </span>
                                <span className="text-foreground text-4xl font-extrabold tracking-tight">
                                    {formatMoney(totalWithGst)}
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="secondary" className="w-fit py-1 text-xs">
                                GST Rate: {gstRate}%
                            </Badge>

                            {showCommissionBadge && (
                                <Badge variant="outline" className="w-fit gap-1.5 py-1 text-xs">
                                    <Receipt className="h-3.5 w-3.5" />
                                    <span>
                                        {price.commType === "PERCENTAGE"
                                            ? `${computeCommissionDisplay(price, currencySymbol)} Fee`
                                            : `${computeCommissionDisplay(price, currencySymbol)} Service Fee`}
                                    </span>
                                </Badge>
                            )}
                        </div>
                    </div>

                    {/* Base, Fee & GST Breakdown */}
                    {showBreakdown && (
                        <div className="border-border/60 bg-card space-y-2.5 rounded-xl border p-4 text-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Base Service Fee</span>
                                <span className="font-medium tabular-nums">
                                    {currencySymbol}
                                    {formatMoney(price.amount)}
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Commission (
                                    {price.commType === "PERCENTAGE" ? "Percentage" : "Fixed"})
                                </span>
                                <span className="font-medium tabular-nums">
                                    {computeCommissionDisplay(price, currencySymbol)}
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    Subtotal (Before GST)
                                </span>
                                <span className="font-medium tabular-nums">
                                    {currencySymbol}
                                    {formatMoney(baseFinalPrice)}
                                </span>
                            </div>

                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    GST ({gstRate}%)
                                </span>
                                <span className="font-medium tabular-nums">
                                    + {currencySymbol}
                                    {formatMoney(gstAmount)}
                                </span>
                            </div>

                            <Separator />

                            <div className="flex items-center justify-between font-semibold">
                                <span>Final Amount (incl. GST)</span>
                                <span className="text-primary tabular-nums">
                                    {currencySymbol}
                                    {formatMoney(totalWithGst)}
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Included Highlights */}
                    {features && features.length > 0 && (
                        <ul className="space-y-2.5">
                            {features.map((feat, idx) => (
                                <li
                                    key={idx}
                                    className="text-foreground/90 flex items-center gap-2.5 text-sm"
                                >
                                    <span className="bg-primary/10 text-primary flex h-5 w-5 shrink-0 items-center justify-center rounded-full">
                                        <Check className="h-3 w-3" />
                                    </span>
                                    <span>{feat.label}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>

                <CardFooter className="border-border/60 flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                        <ShieldCheck className="text-primary h-4 w-4 shrink-0" />
                        <span>Price locked at order creation</span>
                    </div>

                    {showCta &&
                        ctaLabel &&
                        (isEditorPreview ? (
                            <Button type="button" className="w-full gap-2 sm:w-auto">
                                <span>{ctaLabel}</span>
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        ) : (
                            <Link
                                href={targetHref}
                                className={cn(
                                    buttonVariants({ variant: "default" }),
                                    "w-full gap-2 sm:w-auto"
                                )}
                            >
                                <span>{ctaLabel}</span>
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                        ))}
                </CardFooter>
            </Card>
        </section>
    );
}

export const ServicePricingCardBlock: ComponentConfig<ServicePricingCardProps> = {
    label: "Service Pricing Card",
    fields: {
        serviceId: {
            type: "text",
            label: "Service ID",
        },
        badgeText: {
            type: "text",
            label: "Top Badge",
        },
        title: {
            type: "text",
            label: "Card Title",
        },
        subtitle: {
            type: "textarea",
            label: "Subtitle",
        },
        currencySymbol: {
            type: "text",
            label: "Currency Symbol",
        },
        showBreakdown: {
            type: "radio",
            label: "Price Breakdown",
            options: [
                { label: "Show", value: true },
                { label: "Hide", value: false },
            ],
        },
        showCommissionBadge: {
            type: "radio",
            label: "Commission Badge",
            options: [
                { label: "Show", value: true },
                { label: "Hide", value: false },
            ],
        },
        showCta: {
            type: "radio",
            label: "CTA Button",
            options: [
                { label: "Show", value: true },
                { label: "Hide", value: false },
            ],
        },
        ctaLabel: {
            type: "text",
            label: "CTA Button Text",
        },
        ctaHref: {
            type: "text",
            label: "CTA Link (optional)",
        },
        features: {
            type: "array",
            label: "Included Points",
            arrayFields: {
                label: { type: "text", label: "Point" },
            },
            defaultItemProps: {
                label: "Dedicated filing & status tracking",
            },
        },
    },
    defaultProps: {
        serviceId: "",
        badgeText: "Active Plan",
        title: "Service Pricing",
        subtitle: "Transparent pricing with active rate snapshot.",
        currencySymbol: "₹",
        showBreakdown: true,
        showCommissionBadge: true,
        showCta: true,
        ctaLabel: "Continue to Application",
        ctaHref: "",
        features: [
            { label: "End-to-end compliance & filing support" },
            { label: "Document verification before submission" },
            { label: "Real-time order status & audit history" },
        ],
    },
    render: ({ puck, ...props }) => (
        <ServicePricingCard {...props} isEditorPreview={puck.isEditing} />
    ),
};