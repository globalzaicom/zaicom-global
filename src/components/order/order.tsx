"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useReactToPrint } from "react-to-print";
import {
  ArrowLeft,
  Calendar,
  Hash,
  Printer,
  Download,
  Share2,
  Check,
  PackageCheck,
  Clock,
  AlertCircle,
  RefreshCw,
  FileText,
  CreditCard,
  Layers,
  Briefcase,
  IndianRupee,
} from "lucide-react";

import { OrderStatus } from "@/components/status/order-status";
import { OrderCheckout } from "@/components/checkout/order-checkout";
import { OrderDocuments } from "@/components/document/order-document";
import { OrderPayments } from "@/components/payment/order-payment";
import { OrderUserCard } from "@/components/user/order-user";

import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTRPC } from "@/trpc/client";
import { useQuery } from "@tanstack/react-query";

interface OrderProps {
  orderNumber: number | string;
  onDownloadInvoice?: (orderNumber: number | string) => void | Promise<void>;
  canUpdateStatus?: boolean;
  role?: "admin" | "user" | "merchant";
  userId?: string;
}

type DecimalLike = string | number | { toString(): string } | null | undefined;

function toNumber(value: DecimalLike): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (value && typeof value.toString === "function") {
    const parsed = Number(value.toString());
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function formatINR(value: DecimalLike): string {
  const num = toNumber(value);
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDateTime(date: string | Date, locale = "en-IN"): string {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return "Date unavailable";
  }
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
}

function formatStatusLabel(status?: string | null): string {
  if (!status) return "Processing";
  return status
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getStatusBadgeVariant(
  status?: string | null
): "default" | "secondary" | "destructive" | "outline" {
  if (!status) return "secondary";
  const normalized = status.toUpperCase();
  if (
    normalized.includes("CANCEL") ||
    normalized.includes("FAIL") ||
    normalized.includes("REFUND")
  ) {
    return "destructive";
  }
  if (
    normalized.includes("COMPLET") ||
    normalized.includes("DELIVER") ||
    normalized.includes("PAID")
  ) {
    return "default";
  }
  return "secondary";
}

function OrderDetailsSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 rounded-md" />
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-8 w-44" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>

      <Separator />

      <Card className="overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-60" />
        </CardHeader>
        <CardContent className="pt-6">
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>

      <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
        <div className="space-y-6 lg:col-span-4">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function OrderDetails({
  orderNumber,
  onDownloadInvoice,
  canUpdateStatus = false,
  role,
  userId,
}: OrderProps) {
  const trpc = useTRPC();
  const printRef = useRef<HTMLDivElement>(null);

  const [copied, setCopied] = useState(false);
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);

  const parsedOrderNumber =
    typeof orderNumber === "string" ? Number(orderNumber) : orderNumber;
  const isValidOrderNumber =
    typeof parsedOrderNumber === "number" &&
    Number.isFinite(parsedOrderNumber) &&
    parsedOrderNumber > 0;

  const {
    data: order,
    isPending,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery({
    ...trpc.protected.order.getOrderTotalDetailsByOrderNumber.queryOptions(
      parsedOrderNumber
    ),
    enabled: isValidOrderNumber,
  });

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Order-${order?.orderNumber ?? orderNumber ?? "Details"}`,
  });

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined" ? window.location.href : "";
    const shareTitle = `Order #${order?.orderNumber ?? orderNumber}`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: `View details for ${shareTitle}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard && shareUrl) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Ignore clipboard errors
      }
    }
  };

  const handleInvoiceClick = async () => {
    if (onDownloadInvoice) {
      try {
        setIsDownloadingInvoice(true);
        await onDownloadInvoice(order?.orderNumber ?? orderNumber);
      } finally {
        setIsDownloadingInvoice(false);
      }
      return;
    }
    handlePrint();
  };

  const priceBreakdown = useMemo(() => {
    if (!order) return null;

    const baseAmountNum = toNumber(order.baseAmount);
    const commissionNum = toNumber(order.commissionAmount);
    const amountNum = toNumber(order.amount);

    const orderWithOptionalGst = order as typeof order & {
      gstRate?: DecimalLike;
      price?: { gstRate?: DecimalLike } | null;
    };
    const rawGstRate = Math.min(
      100,
      Math.max(
        0,
        toNumber(
          orderWithOptionalGst.gstRate ??
            orderWithOptionalGst.price?.gstRate ??
            0
        )
      )
    );

    const gstRateLabel = `${
      Number.isInteger(rawGstRate)
        ? rawGstRate
        : Number(rawGstRate.toFixed(2))
    }%`;

    // Merchant pays: baseAmount + GST%
    const baseGstNum = (baseAmountNum * rawGstRate) / 100;
    const merchantPaysNum = baseAmountNum + baseGstNum;

    // Customer pays: amount (baseAmount + commissionAmount) + GST%
    const userGstNum = (amountNum * rawGstRate) / 100;
    const userPaysNum = amountNum + userGstNum;

    return {
      baseAmount: formatINR(baseAmountNum),
      baseGstAmount: formatINR(baseGstNum),
      merchantPays: formatINR(merchantPaysNum),
      commissionAmount: formatINR(commissionNum),
      amount: formatINR(amountNum),
      userGstAmount: formatINR(userGstNum),
      userPays: formatINR(userPaysNum),
      gstRateLabel,
    };
  }, [order]);

  if (!isValidOrderNumber) {
    return (
      <div className="mx-auto w-full max-w-3xl p-4 md:p-8">
        <Card className="flex flex-col items-center justify-center border-dashed p-12 text-center">
          <AlertCircle className="text-destructive mb-4 h-12 w-12" />
          <CardTitle className="text-xl">Invalid Order Number</CardTitle>
          <CardDescription className="mt-2 max-w-sm">
            The order number &ldquo;{String(orderNumber)}&rdquo; is not valid.
            Please check the link and try again.
          </CardDescription>
          <Link
            href="/orders"
            className={cn(buttonVariants({ variant: "outline" }), "mt-6")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Orders
          </Link>
        </Card>
      </div>
    );
  }

  if (isPending) {
    return <OrderDetailsSkeleton />;
  }

  if (isError) {
    return (
      <div className="mx-auto w-full max-w-3xl p-4 md:p-8">
        <Card className="border-destructive/40 flex flex-col items-center justify-center p-12 text-center shadow-sm">
          <AlertCircle className="text-destructive mb-4 h-12 w-12" />
          <CardTitle className="text-xl">Unable to Load Order</CardTitle>
          <CardDescription className="mt-2 max-w-md">
            {error?.message ||
              "Something went wrong while fetching your order details. Please try again."}
          </CardDescription>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/orders"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Orders
            </Link>
            <Button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw
                className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")}
              />
              {isFetching ? "Retrying..." : "Try Again"}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto w-full max-w-3xl p-4 md:p-8">
        <Card className="flex flex-col items-center justify-center border-dashed p-12 text-center">
          <PackageCheck className="text-muted-foreground mb-4 h-12 w-12" />
          <CardTitle className="text-xl">Order Not Found</CardTitle>
          <CardDescription className="mt-2 max-w-sm">
            We could&apos;t find the details for order #{parsedOrderNumber}. It
            may have been removed or you may not have access to view it.
          </CardDescription>
          <Link
            href="/orders"
            className={cn(buttonVariants({ variant: "outline" }), "mt-6")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Orders
          </Link>
        </Card>
      </div>
    );
  }

  const displayOrderNumber = order.orderNumber ?? parsedOrderNumber;
  const orderCode = `ORD-${displayOrderNumber}`;
  const formattedDate = order.createdAt
    ? formatDateTime(order.createdAt)
    : "Date unavailable";
  const statusLabel = formatStatusLabel(String(order.status));
  const serviceName = order.service?.name ?? "Service";
  const serviceSlug = order.service?.slug;
  const paymentCount = Array.isArray(order.payments)
    ? order.payments.length
    : 0;
  const documentCount = Array.isArray(order.documents)
    ? order.documents.length
    : 0;

  return (
    <div
      ref={printRef}
      className="print-container mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8"
    >
      {/* Top Breadcrumb & Action Bar */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 sm:items-center">
          <Link
            href="/orders"
            aria-label="Back to orders"
            className={cn(
              buttonVariants({ variant: "outline", size: "icon" }),
              "no-print mt-0.5 h-9 w-9 shrink-0 sm:mt-0"
            )}
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                Order #{displayOrderNumber}
              </h1>
              <Badge variant={getStatusBadgeVariant(String(order.status))}>
                {statusLabel}
              </Badge>
              {isFetching && (
                <span className="text-muted-foreground no-print inline-flex items-center gap-1 text-xs">
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  Syncing
                </span>
              )}
            </div>
            <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                Placed on {formattedDate}
              </span>
              <span className="flex items-center gap-1 font-mono text-xs">
                <Hash className="h-3 w-3 shrink-0" />
                {orderCode}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="no-print flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handlePrint()}
            className="hidden sm:inline-flex"
          >
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleShare}
          >
            {copied ? (
              <>
                <Check className="text-primary mr-2 h-4 w-4" />
                Copied
              </>
            ) : (
              <>
                <Share2 className="mr-2 h-4 w-4" />
                Share
              </>
            )}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleInvoiceClick}
            disabled={isDownloadingInvoice}
          >
            <Download
              className={cn(
                "mr-2 h-4 w-4",
                isDownloadingInvoice && "animate-bounce"
              )}
            />
            {isDownloadingInvoice ? "Preparing..." : "Invoice"}
          </Button>
        </div>
      </header>

      <Separator />

      {/* Order Lifecycle / Progress Status Banner */}
      <section aria-label="Order Status">
        <Card className="border-border/70 overflow-hidden shadow-sm">
          <div className="bg-primary/70 h-1 w-full" />
          <CardHeader className="bg-muted/30 pb-4">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold">
                  Order Progress
                </CardTitle>
                <CardDescription>
                  Real-time tracking and fulfillment milestones
                </CardDescription>
              </div>
              <Clock className="text-muted-foreground h-4 w-4 shrink-0" />
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {Array.isArray(order.history) && order.history.length > 0 ? (
              <OrderStatus
                orderId={order.id}
                statuses={order.history}
                canChangeStatus={
                  canUpdateStatus &&
                  (role === "admin" ||
                    (role === "merchant" && order.merchantId === userId) ||
                    role === "user")
                }
                onStatusUpdated={() => refetch()}
              />
            ) : (
              <p className="text-muted-foreground text-sm">
                No status milestones recorded yet. Current status:{" "}
                <span className="text-foreground font-medium">
                  {statusLabel}
                </span>
                .
              </p>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Main 12-Column Responsive Grid */}
      <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column (8 cols): Service & Pricing Breakdown, Payments & Documents */}
        <div className="w-full min-w-0 space-y-6 lg:col-span-8">
          {/* Integrated Service & Order Breakdown Card */}
          <Card className="border-border/70 w-full shadow-sm">
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                  <span className="bg-primary/10 text-primary inline-flex h-7 w-7 items-center justify-center rounded-lg">
                    <Briefcase className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-mono">{orderCode}</span>
                  {serviceSlug ? (
                    <>
                      <span>•</span>
                      <Link
                        href={`/services/${serviceSlug}`}
                        className="hover:text-foreground truncate underline-offset-4 hover:underline"
                      >
                        {serviceSlug}
                      </Link>
                    </>
                  ) : null}
                </div>

                {order.service?.isActive !== undefined && (
                  <Badge
                    variant={order.service.isActive ? "secondary" : "outline"}
                  >
                    {order.service.isActive ? "Active Service" : "Inactive"}
                  </Badge>
                )}
              </div>

              <div className="space-y-1">
                <CardTitle className="text-xl leading-snug">
                  {serviceName}
                </CardTitle>
                {order.service?.description ? (
                  <CardDescription className="text-sm leading-relaxed">
                    {order.service.description}
                  </CardDescription>
                ) : null}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Role-Aware Price Breakdown */}
              {priceBreakdown && (
                <div className="border-border bg-card w-full overflow-hidden rounded-xl border shadow-2xs">
                  {role === "user" ? (
                    /* User View: amount + GST% */
                    <div className="divide-border grid grid-cols-3 divide-x">
                      <div className="flex flex-col items-start justify-center px-4 py-3">
                        <span className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
                          Amount
                        </span>
                        <span className="text-foreground mt-0.5 inline-flex items-center text-xs font-semibold tabular-nums sm:text-sm">
                          <IndianRupee className="size-3.5" />
                          {priceBreakdown.amount}
                        </span>
                      </div>

                      <div className="flex flex-col items-center justify-center px-4 py-3 text-center">
                        <span className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
                          GST ({priceBreakdown.gstRateLabel})
                        </span>
                        <span className="text-foreground mt-0.5 inline-flex items-center text-xs font-semibold tabular-nums sm:text-sm">
                          +<IndianRupee className="size-3.5" />
                          {priceBreakdown.userGstAmount}
                        </span>
                      </div>

                      <div className="bg-primary/5 flex flex-col items-end justify-center px-4 py-3 text-right">
                        <span className="text-primary text-[10px] font-semibold tracking-wider uppercase">
                          Total Paid
                        </span>
                        <span className="text-foreground mt-0.5 inline-flex items-center text-sm font-bold tabular-nums sm:text-base">
                          <IndianRupee className="size-4" />
                          {priceBreakdown.userPays}
                        </span>
                      </div>
                    </div>
                  ) : (
                    /* Merchant & Admin View: Merchant Pays (Base + GST%) vs User Pays (Amount + GST%) + Commission */
                    <div className="divide-border divide-y">
                      <div className="divide-border grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                        <div className="bg-muted/30 flex items-center justify-between gap-3 px-4 py-3">
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-foreground text-[11px] font-semibold tracking-wide uppercase">
                              {role === "merchant"
                                ? `You Pay (Base + GST ${priceBreakdown.gstRateLabel})`
                                : `Merchant Pays (Base + GST ${priceBreakdown.gstRateLabel})`}
                            </p>
                            <p className="text-muted-foreground truncate text-[11px] tabular-nums">
                              ₹{priceBreakdown.baseAmount} + ₹
                              {priceBreakdown.baseGstAmount} GST
                            </p>
                          </div>
                          <span className="text-foreground inline-flex shrink-0 items-center text-base font-bold tabular-nums">
                            <IndianRupee className="size-4" />
                            {priceBreakdown.merchantPays}
                          </span>
                        </div>

                        <div className="bg-primary/5 flex items-center justify-between gap-3 px-4 py-3">
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-primary text-[11px] font-semibold tracking-wide uppercase">
                              {role === "merchant"
                                ? "Customer Gives You"
                                : "User Pays"}
                            </p>
                            <p className="text-muted-foreground truncate text-[11px] tabular-nums">
                              ₹{priceBreakdown.amount} + ₹
                              {priceBreakdown.userGstAmount} GST (
                              {priceBreakdown.gstRateLabel})
                            </p>
                          </div>
                          <span className="text-foreground inline-flex shrink-0 items-center text-lg font-bold tabular-nums">
                            <IndianRupee className="size-4" />
                            {priceBreakdown.userPays}
                          </span>
                        </div>
                      </div>

                      <div className="divide-border grid grid-cols-3 divide-x px-1 py-2.5">
                        <div className="flex flex-col items-start justify-center px-3">
                          <span className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
                            Base Amount
                          </span>
                          <span className="text-foreground mt-0.5 inline-flex items-center text-xs font-semibold tabular-nums sm:text-sm">
                            <IndianRupee className="size-3.5" />
                            {priceBreakdown.baseAmount}
                          </span>
                        </div>

                        <div className="flex flex-col items-center justify-center px-3 text-center">
                          <span className="text-muted-foreground truncate text-[10px] font-medium tracking-wider uppercase">
                            Commission
                          </span>
                          <span className="text-foreground mt-0.5 inline-flex items-center text-xs font-semibold tabular-nums sm:text-sm">
                            +<IndianRupee className="size-3.5" />
                            {priceBreakdown.commissionAmount}
                          </span>
                        </div>

                        <div className="flex flex-col items-end justify-center px-3 text-right">
                          <span className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
                            Final Price
                          </span>
                          <span className="text-primary mt-0.5 inline-flex items-center text-xs font-semibold tabular-nums sm:text-sm">
                            =<IndianRupee className="size-3.5" />
                            {priceBreakdown.amount}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <Separator />

              <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Created {formatDateTime(order.createdAt)}
                </span>

                <span className="inline-flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" />
                    {documentCount}{" "}
                    {documentCount === 1 ? "document" : "documents"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CreditCard className="h-3.5 w-3.5" />
                    {paymentCount} {paymentCount === 1 ? "payment" : "payments"}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-mono"
                    title={order.id}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    {order.id.slice(0, 8)}
                  </span>
                </span>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="payments" className="block w-full min-w-0">
            <div className="flex w-full items-center justify-between">
              <TabsList className="no-print grid w-full max-w-md grid-cols-2">
                <TabsTrigger value="payments" className="gap-1.5">
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>Payments</span>
                  {paymentCount > 0 && (
                    <Badge
                      variant="secondary"
                      className="ml-0.5 h-5 px-1.5 text-[11px]"
                    >
                      {paymentCount}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="documents" className="gap-1.5">
                  <FileText className="h-3.5 w-3.5" />
                  <span>Documents</span>
                  {documentCount > 0 && (
                    <Badge
                      variant="secondary"
                      className="ml-0.5 h-5 px-1.5 text-[11px]"
                    >
                      {documentCount}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent
              value="payments"
              className="mt-4 block w-full min-w-0 space-y-4"
            >
              <div className="w-full min-w-0">
                <OrderPayments
                  payments={order.payments ?? []}
                  orderId={order.id}
                  onSuccess={refetch}
                />
              </div>
            </TabsContent>

            <TabsContent
              value="documents"
              className="mt-4 block w-full min-w-0 space-y-4"
            >
              <div className="w-full min-w-0">
                <OrderDocuments documents={order.documents ?? []} />
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column (4 cols): Sticky Customer, Merchant & Checkout Sidebar */}
        <aside
          aria-label="Order Summary and Parties"
          className="w-full min-w-0 space-y-6 lg:col-span-4"
        >
          <div className="print-unstick space-y-6 lg:sticky lg:top-6">
            {order.user && <OrderUserCard user={order.user} />}
            {order.merchant && <OrderUserCard user={order.merchant} />}
            {order.checkout && <OrderCheckout checkout={order.checkout} />}
          </div>
        </aside>
      </div>
    </div>
  );
}