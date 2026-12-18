"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { CreatePriceForm } from "@/components/price/create-price-form";
import { toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    AlertCircle,
    CheckCircle2,
    Coins,
    Loader2,
    Percent,
    Tag,
} from "lucide-react";

interface ListPriceProps {
    serviceId: string;
}

type DecimalLike =
    | number
    | string
    | { toNumber?: () => number; toString(): string };

function toNumber(value: DecimalLike): number {
    if (typeof value === "number") return value;
    if (typeof value === "string") return Number(value) || 0;
    if (typeof value?.toNumber === "function") return value.toNumber();
    return Number(value.toString()) || 0;
}

function formatCurrency(value: DecimalLike): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(toNumber(value));
}

function formatGstRate(value: DecimalLike): string {
    const rate = toNumber(value);
    return `${Number.isInteger(rate) ? rate : Number(rate.toFixed(2))}%`;
}

export function ListPrice({ serviceId }: ListPriceProps) {
    const trpc = useTRPC();
    const queryClient = useQueryClient();
    const [activatingPriceId, setActivatingPriceId] = React.useState<
        string | null
    >(null);

    const pricesQueryOptions = trpc.admin.price.getPrices.queryOptions(serviceId);
    const {
        data: prices,
        isPending,
        isError,
        error,
        refetch,
    } = useQuery(pricesQueryOptions);

    const markActivePriceMutation = useMutation(
        trpc.admin.price.markActivePrice.mutationOptions({
            onMutate: (priceId) => {
                setActivatingPriceId(typeof priceId === "string" ? priceId : null);
            },
            onSuccess: async () => {
                toast.add({
                    type: "success",
                    description: "Active pricing tier updated",
                });
                await queryClient.invalidateQueries({
                    queryKey: pricesQueryOptions.queryKey,
                });
            },
            onError: (err) => {
                toast.add({
                    type: "error",
                    description: err.message || "Failed to activate pricing tier",
                });
            },
            onSettled: () => {
                setActivatingPriceId(null);
            },
        })
    );

    const handleMarkActive = (priceId: string) => {
        markActivePriceMutation.mutate(priceId);
    };

    const tierCount = prices?.length ?? 0;

    return (
        <Card className="border-border/60 overflow-hidden shadow-xs">
            <CardHeader className="bg-muted/20 flex flex-col gap-4 pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                    <div className="border-primary/20 bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
                        <Tag className="size-5" />
                    </div>

                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="text-lg font-semibold tracking-tight">
                                Pricing Tiers
                            </CardTitle>
                            {tierCount > 0 && (
                                <Badge
                                    variant="secondary"
                                    className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                                >
                                    {tierCount} {tierCount === 1 ? "tier" : "tiers"}
                                </Badge>
                            )}
                        </div>
                        <CardDescription className="text-sm">
                            Manage base amounts, commissions, GST rates, and merchant vs. user
                            payable totals.
                        </CardDescription>
                    </div>
                </div>

                <div className="shrink-0">
                    <CreatePriceForm
                        serviceId={serviceId}
                        success={() => {
                            void refetch();
                        }}
                    />
                </div>
            </CardHeader>

            <Separator />

            <CardContent className="pt-6">
                {isPending ? (
                    <div className="space-y-3">
                        <Skeleton className="h-10 w-full rounded-lg" />
                        <Skeleton className="h-14 w-full rounded-xl" />
                        <Skeleton className="h-14 w-full rounded-xl" />
                    </div>
                ) : isError ? (
                    <div className="border-destructive/30 bg-destructive/5 flex flex-col items-center justify-center gap-3 rounded-xl border px-6 py-10 text-center sm:flex-row sm:justify-between sm:text-left">
                        <div className="flex items-center gap-3">
                            <div className="bg-destructive/10 text-destructive flex size-10 shrink-0 items-center justify-center rounded-full">
                                <AlertCircle className="size-5" />
                            </div>
                            <div className="space-y-0.5">
                                <p className="text-foreground text-sm font-semibold">
                                    Failed to load pricing tiers
                                </p>
                                <p className="text-destructive text-xs">
                                    {error.message || "Could not load pricing tiers."}
                                </p>
                            </div>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void refetch()}
                            className="shrink-0"
                        >
                            Retry
                        </Button>
                    </div>
                ) : !prices || prices.length === 0 ? (
                    <div className="border-border/70 bg-muted/15 flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center">
                        <div className="bg-muted text-muted-foreground mb-3 flex size-12 items-center justify-center rounded-full">
                            <Coins className="size-6" />
                        </div>
                        <p className="text-foreground text-sm font-semibold">
                            No pricing tiers yet
                        </p>
                        <p className="text-muted-foreground mt-1 max-w-sm text-xs leading-relaxed">
                            Click <span className="text-foreground font-medium">Add Pricing</span>{" "}
                            above to create the first pricing tier for this service.
                        </p>
                    </div>
                ) : (
                    <div className="border-border/60 overflow-x-auto rounded-xl border">
                        <Table>
                            <TableHeader className="bg-muted/35">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="font-semibold">Base Amount</TableHead>
                                    <TableHead className="font-semibold">Commission</TableHead>
                                    <TableHead className="font-semibold">GST</TableHead>
                                    <TableHead className="font-semibold">Merchant Pays</TableHead>
                                    <TableHead className="font-semibold">User Pays</TableHead>
                                    <TableHead className="font-semibold">Status</TableHead>
                                    <TableHead className="text-right font-semibold">
                                        Action
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody className="divide-y divide-border/50">
                                {prices.map((price) => {
                                    const isRowActivating =
                                        markActivePriceMutation.isPending &&
                                        activatingPriceId === price.id;

                                    const baseAmount = toNumber(price.amount);
                                    const commNum = toNumber(price.commValue);
                                    const gstRate = Math.min(
                                        100,
                                        Math.max(0, toNumber(price.gstRate))
                                    );
                                    const isPercentage = price.commType === "PERCENTAGE";

                                    const commissionRupees = isPercentage
                                        ? (baseAmount * commNum) / 100
                                        : commNum;
                                    const finalPrice = toNumber(price.finalPrice);

                                    // Merchant pays: Base + GST%
                                    const merchantGst = (baseAmount * gstRate) / 100;
                                    const merchantPays = baseAmount + merchantGst;

                                    // User pays: Final Price + GST%
                                    const userGst = (finalPrice * gstRate) / 100;
                                    const userPays = finalPrice + userGst;

                                    return (
                                        <TableRow
                                            key={price.id}
                                            className={
                                                price.isActive
                                                    ? "bg-primary/[0.03] hover:bg-primary/[0.06]"
                                                    : "hover:bg-muted/30"
                                            }
                                        >
                                            <TableCell className="text-foreground font-medium tabular-nums">
                                                {formatCurrency(baseAmount)}
                                            </TableCell>
                                            <TableCell className="tabular-nums">
                                                <div className="flex flex-col">
                                                    <span className="text-foreground inline-flex items-center gap-1 text-xs font-medium sm:text-sm">
                                                        {isPercentage ? (
                                                            <>
                                                                <Percent className="size-3.5 shrink-0" />
                                                                <span>{commNum}%</span>
                                                            </>
                                                        ) : (
                                                            <span>{formatCurrency(commNum)}</span>
                                                        )}
                                                    </span>
                                                    <span className="text-muted-foreground text-[11px]">
                                                        +{formatCurrency(commissionRupees)}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="tabular-nums">
                                                <Badge
                                                    variant="outline"
                                                    className="rounded-md px-2 py-0.5 text-xs font-medium"
                                                >
                                                    {formatGstRate(gstRate)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="tabular-nums">
                                                <div className="flex flex-col">
                                                    <span className="text-foreground font-semibold">
                                                        {formatCurrency(merchantPays)}
                                                    </span>
                                                    <span className="text-muted-foreground text-[11px]">
                                                        Base + {formatCurrency(merchantGst)} GST
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="tabular-nums">
                                                <div className="flex flex-col">
                                                    <span className="text-primary font-semibold">
                                                        {formatCurrency(userPays)}
                                                    </span>
                                                    <span className="text-muted-foreground text-[11px]">
                                                        {formatCurrency(finalPrice)} +{" "}
                                                        {formatCurrency(userGst)} GST
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {price.isActive ? (
                                                    <Badge
                                                        variant="default"
                                                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                                                    >
                                                        <CheckCircle2 className="size-3" />
                                                        <span>Active</span>
                                                    </Badge>
                                                ) : (
                                                    <Badge
                                                        variant="secondary"
                                                        className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                                                    >
                                                        Inactive
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    size="sm"
                                                    variant={price.isActive ? "ghost" : "outline"}
                                                    disabled={
                                                        price.isActive || markActivePriceMutation.isPending
                                                    }
                                                    onClick={() => handleMarkActive(price.id)}
                                                    className="min-w-28"
                                                >
                                                    {isRowActivating && (
                                                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                                                    )}
                                                    <span>
                                                        {price.isActive ? "Current Active" : "Set Active"}
                                                    </span>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}