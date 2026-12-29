"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { ComponentConfig } from "@puckeditor/core";
import {
    Check,
    ArrowRight,
    Receipt,
    ShieldCheck,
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
import { Button } from "@/components/ui/button";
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
    badgeText = "Service plan",
    title = "Service pricing",
    subtitle = "Review your fees and taxes before you apply.",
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

    const commission = computeCommissionDisplay(price, currencySymbol);
    const included = features.filter(({ label }) => label.trim());
    const actionClass = "group flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-[#baf6cc] px-4 py-3 text-center text-sm font-semibold text-[#0a392e] transition-colors hover:bg-[#dcffe6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
    const action = (
        <>
            <span>{ctaLabel}</span>
            <ArrowRight aria-hidden className="size-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
        </>
    );
    const hasDetails = showBreakdown || included.length > 0;

    return (
        <section className="@container mx-auto w-full max-w-4xl px-4 py-8 [overflow-wrap:anywhere]">
            <div className={cn(
                "bg-card text-card-foreground border-border/70 mx-auto grid overflow-hidden rounded-3xl border shadow-[0_18px_55px_-25px_rgba(8,57,45,0.28)]",
                hasDetails ? "@[42rem]:grid-cols-[0.95fr_1.05fr]" : "max-w-md"
            )}>
                <div className="relative isolate flex min-w-0 flex-col overflow-hidden bg-linear-to-br from-[#083e35] via-[#095044] to-[#07362f] p-6 text-white @[28rem]:p-8">
                    <svg aria-hidden="true" viewBox="0 0 400 400" fill="none"
                        className="pointer-events-none absolute -top-20 -right-40 -z-10 w-96 text-emerald-200/15">
                        {Array.from({ length: 25 }, (_, i) => (
                            <ellipse key={i} cx="200" cy="200" rx={80 + i * 4} ry={170 - i * 2}
                                transform={`rotate(${i * 4} 200 200)`} stroke="currentColor" />
                        ))}
                    </svg>
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium">
                        {badgeText && (
                            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5">
                                {badgeText}
                            </span>
                        )}
                        <span className="flex items-center gap-2 text-emerald-50">
                            <span className={cn("size-2 shrink-0 rounded-full", price.isActive ? "bg-emerald-300" : "bg-amber-300")} />
                            {price.isActive ? "Active rate" : "Archived rate"}
                        </span>
                    </div>
                    <h2 className="mt-7 text-3xl font-semibold tracking-tight">{title}</h2>
                    {subtitle && <p className="mt-2 text-sm leading-6 text-emerald-50/85">{subtitle}</p>}
                    <div className="my-auto py-8">
                        <p className="text-xs font-semibold tracking-[0.14em] text-emerald-100 uppercase">Total payable</p>
                        <p className="mt-2 text-[clamp(2rem,7cqi,3.25rem)] leading-tight font-semibold tracking-tight tabular-nums">
                            <span className="mr-1 text-[0.72em] font-medium text-emerald-100">{currencySymbol}</span>
                            {formatMoney(totalWithGst)}
                        </p>
                        <p className="mt-1 text-sm text-emerald-50/85">Includes {gstRate}% GST</p>
                        {showCommissionBadge && (
                            <span className="mt-4 inline-flex max-w-full items-center gap-2 rounded-lg bg-black/15 px-3 py-2 text-xs text-emerald-50">
                                <Receipt aria-hidden className="size-4 shrink-0" />
                                <span>{commission} commission included</span>
                            </span>
                        )}
                    </div>
                    <div className="space-y-3">
                        {showCta && ctaLabel && (isEditorPreview ? (
                            <button type="button" disabled className={actionClass}>{action}</button>
                        ) : (
                            <Link href={targetHref} className={actionClass}>{action}</Link>
                        ))}
                        <p className="flex items-center justify-center gap-2 text-xs text-emerald-50/85">
                            <ShieldCheck aria-hidden className="size-4 shrink-0" />
                            Price locked at order creation
                        </p>
                    </div>
                </div>
                {hasDetails && (
                    <div className="flex min-w-0 flex-col justify-center gap-7 p-6 @[28rem]:p-8">
                        {showBreakdown && (
                            <div>
                                <h3 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
                                    <Receipt aria-hidden className="size-5 text-emerald-700 dark:text-emerald-300" />
                                    Price breakdown
                                </h3>
                                <dl className="mt-5 space-y-3.5 text-sm">
                                    {[
                                        ["Base service fee", currencySymbol + formatMoney(price.amount)],
                                        [price.commType === "FIXED" ? "Fixed commission" : "Commission rate", commission],
                                        ["Subtotal before GST", currencySymbol + formatMoney(baseFinalPrice)],
                                        [`GST (${gstRate}%)`, currencySymbol + formatMoney(gstAmount)],
                                    ].map(([label, amount]) => (
                                        <div key={label} className="flex justify-between gap-3">
                                            <dt className="text-muted-foreground">{label}</dt>
                                            <dd className="text-right font-medium tabular-nums">{amount}</dd>
                                        </div>
                                    ))}
                                    <div className="border-border flex justify-between gap-3 border-t border-dashed pt-4 text-base font-semibold">
                                        <dt>Total including GST</dt>
                                        <dd className="text-right text-emerald-800 tabular-nums dark:text-emerald-300">
                                            {currencySymbol}{formatMoney(totalWithGst)}
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                        )}
                        {included.length > 0 && (
                            <div className="rounded-2xl bg-[#f1f8f4] p-5 dark:bg-emerald-400/10">
                                <h3 className="font-semibold tracking-tight">What’s included</h3>
                                <ul className="mt-3 space-y-3">
                                    {included.map(({ label }, index) => (
                                        <li key={index} className="flex items-start gap-2.5 text-sm leading-5">
                                            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-300/15 dark:text-emerald-200">
                                                <Check aria-hidden className="size-3.5" strokeWidth={2.5} />
                                            </span>
                                            {label}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>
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
        badgeText: "Service plan",
        title: "Service pricing",
        subtitle: "Review your fees and taxes before you apply.",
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