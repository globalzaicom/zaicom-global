// components/order-card.tsx
import Link from "next/link";
import { Calendar, FileText, Layers, Receipt } from "lucide-react";
import type { OrderRouterOutputs } from "@/server/api/routers/protected/order";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type OrderTotalDetails = OrderRouterOutputs["getOrderTotalDetailsByOrderNumber"];

interface OrderCardProps {
  order: OrderTotalDetails;
  detailHref?: string;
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

function formatCurrency(value: DecimalLike, currency = "INR", locale = "en-IN"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(toNumber(value));
}

function formatDate(date: string | Date, locale = "en-IN"): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

function getStatusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "COMPLETED":
    case "PAID":
      return "default";
    case "CANCELLED":
    case "FAILED":
    case "REFUNDED":
      return "destructive";
    case "IN_PROGRESS":
    case "PROCESSING":
      return "secondary";
    default:
      return "outline";
  }
}

function formatStatusLabel(status: string): string {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function OrderCard({ order, detailHref }: OrderCardProps) {
  const orderCode = `ORD-${order.orderNumber}`;
  const serviceName = order.service?.name ?? "Service";
  const serviceSlug = order.service?.slug;
  const statusLabel = formatStatusLabel(String(order.status));
  const documentsCount = Array.isArray(order.documents) ? order.documents.length : 0;

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="font-mono">{orderCode}</span>
            {serviceSlug ? (
              <>
                <span>•</span>
                <span className="truncate">{serviceSlug}</span>
              </>
            ) : null}
          </div>
          <CardTitle className="text-lg leading-snug">{serviceName}</CardTitle>
          {order.service?.description ? (
            <CardDescription className="line-clamp-2">
              {order.service.description}
            </CardDescription>
          ) : null}
        </div>

        <CardAction>
          <Badge variant={getStatusVariant(String(order.status))}>{statusLabel}</Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Total Paid</p>
            <p className="text-base font-semibold tabular-nums">
              {formatCurrency(order.amount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Base Amount</p>
            <p className="text-sm font-medium tabular-nums">
              {formatCurrency(order.baseAmount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Platform Fee</p>
            <p className="text-sm font-medium tabular-nums">
              {formatCurrency(order.commissionAmount)}
            </p>
          </div>
        </div>

        <Separator />

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            Created {formatDate(order.createdAt)}
          </span>

          <span className="inline-flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <FileText className="h-3.5 w-3.5" />
              {documentsCount} {documentsCount === 1 ? "doc" : "docs"}
            </span>
            <span className="inline-flex items-center gap-1 font-mono">
              <Layers className="h-3.5 w-3.5" />
              {order.id.slice(0, 8)}
            </span>
          </span>
        </div>
      </CardContent>

      {detailHref ? (
        <CardFooter className="justify-end border-t pt-4">
          <Button
            variant="outline"
            size="sm"
            render={<Link href={detailHref} />}
          >
            <Receipt className="mr-1.5 h-3.5 w-3.5" />
            View Order Details
          </Button>
        </CardFooter>
      ) : null}
    </Card>
  );
}