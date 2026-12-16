"use client";

import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import {
    Check,
    Copy,
    CreditCard,
    FileJson,
    Loader2,
    X,
} from "lucide-react";

import type { OrderRouterOutputs } from "@/server/api/routers/protected/order";
import { useTRPC } from "@/trpc/client";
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
import {RazorpayResponse} from "@/components/providers/razorpay-provider";

type PaymentItem =
    OrderRouterOutputs["getOrderTotalDetailsByOrderNumber"]["payments"][number];


interface OrderPaymentProps {
    orderId:string
    payments: OrderRouterOutputs["getOrderTotalDetailsByOrderNumber"]["payments"];
    onSuccess?: () => void;
}

const INDIAN_LOCALE = "en-IN";
const INDIAN_TIME_ZONE = "Asia/Kolkata";

function isCompletedPaymentStatus(status: unknown): boolean {
    const normalized = String(status ?? "").toUpperCase();
    return (
        normalized.includes("PAID") ||
        normalized.includes("SUCCESS") ||
        normalized.includes("CAPTURED") ||
        normalized.includes("COMPLETED")
    );
}

function formatAmount(
    value: PaymentItem["amount"] | PaymentItem["refundedAmount"],
    currency: string
) {
    if (value === null || value === undefined) return "—";
    const numeric =
        typeof value === "object" && value !== null && "toNumber" in value
            ? (value as { toNumber: () => number }).toNumber()
            : Number(value);

    if (Number.isNaN(numeric)) return String(value);

    const normalizedCurrency = (currency || "INR").toUpperCase();

    try {
        return new Intl.NumberFormat(INDIAN_LOCALE, {
            style: "currency",
            currency: normalizedCurrency,
            maximumFractionDigits: 2,
        }).format(numeric);
    } catch {
        return `${normalizedCurrency} ${numeric.toLocaleString(INDIAN_LOCALE, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    }
}

function formatDate(date: Date | string | null | undefined) {
    if (!date) return "—";
    const parsed = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";

    return `${new Intl.DateTimeFormat(INDIAN_LOCALE, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: INDIAN_TIME_ZONE,
    }).format(parsed)} IST`;
}

function getStatusBadgeVariant(
    status: PaymentItem["status"]
): "default" | "secondary" | "destructive" | "outline" {
    const normalized = String(status).toUpperCase();
    if (normalized.includes("FAIL") || normalized.includes("CANCEL")) {
        return "destructive";
    }
    if (isCompletedPaymentStatus(normalized)) {
        return "default";
    }
    if (normalized.includes("REFUND") || normalized.includes("PEND")) {
        return "secondary";
    }
    return "outline";
}

async function copyToClipboard(text: string): Promise<boolean> {
    if (!text || typeof navigator === "undefined" || !navigator.clipboard) {
        return false;
    }
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
}

function CopyableValue({
                           label,
                           value,
                       }: {
    label: string;
    value: string | null | undefined;
}) {
    const [copied, setCopied] = React.useState(false);

    if (!value) {
        return (
            <div className="min-w-0 space-y-1">
                <p className="text-muted-foreground text-xs font-medium">{label}</p>
                <p className="text-muted-foreground text-sm">—</p>
            </div>
        );
    }

    const handleCopy = async () => {
        const ok = await copyToClipboard(value);
        if (!ok) return;
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className="min-w-0 space-y-1">
            <p className="text-muted-foreground text-xs font-medium">{label}</p>
            <div className="flex items-center gap-1.5">
                <code className="bg-muted truncate rounded px-1.5 py-0.5 font-mono text-xs">
                    {value}
                </code>
                <button
                    type="button"
                    onClick={() => void handleCopy()}
                    aria-label={`Copy ${label}`}
                    className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors"
                >
                    {copied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                        <Copy className="h-3.5 w-3.5" />
                    )}
                </button>
            </div>
        </div>
    );
}

function RawPayloadModal({
                             txnId,
                             rawPayload,
                         }: {
    txnId: string;
    rawPayload: PaymentItem["rawPayload"];
}) {
    const [copiedJson, setCopiedJson] = React.useState(false);

    if (rawPayload === null || rawPayload === undefined) {
        return (
            <div className="min-w-0 space-y-1">
                <p className="text-muted-foreground text-xs font-medium">Raw Payload</p>
                <p className="text-muted-foreground text-sm">—</p>
            </div>
        );
    }

    const formattedJson =
        typeof rawPayload === "string"
            ? rawPayload
            : JSON.stringify(rawPayload, null, 2);

    const handleCopyJson = async () => {
        const ok = await copyToClipboard(formattedJson);
        if (!ok) return;
        setCopiedJson(true);
        setTimeout(() => setCopiedJson(false), 1500);
    };

    return (
        <div className="min-w-0 space-y-1">
            <p className="text-muted-foreground text-xs font-medium">Raw Payload</p>
            <Dialog.Root>
                <Dialog.Trigger
                    render={
                        <button
                            type="button"
                            className="border-input bg-background hover:bg-accent hover:text-accent-foreground inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium shadow-2xs transition-colors"
                        />
                    }
                >
                    <FileJson className="h-3.5 w-3.5" />
                    Inspect JSON
                </Dialog.Trigger>

                <Dialog.Portal>
                    <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]" />
                    <Dialog.Popup className="bg-background fixed top-1/2 left-1/2 z-50 w-full max-w-2xl -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
                        <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1">
                                <Dialog.Title className="text-base font-semibold">
                                    Raw Payment Payload
                                </Dialog.Title>
                                <Dialog.Description className="text-muted-foreground text-xs">
                                    Transaction ID:{" "}
                                    <code className="bg-muted rounded px-1.5 py-0.5 font-mono">
                                        {txnId}
                                    </code>
                                </Dialog.Description>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => void handleCopyJson()}
                                    aria-label="Copy JSON payload"
                                    className="border-input bg-background text-muted-foreground hover:bg-muted hover:text-foreground inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors"
                                >
                                    {copiedJson ? (
                                        <>
                                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                                            Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3.5 w-3.5" />
                                            Copy JSON
                                        </>
                                    )}
                                </button>
                                <Dialog.Close
                                    aria-label="Close modal"
                                    className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                </Dialog.Close>
                            </div>
                        </div>

                        <pre className="bg-muted mt-4 max-h-[60vh] overflow-auto rounded-lg border p-4 font-mono text-xs leading-relaxed">
              {formattedJson}
            </pre>
                    </Dialog.Popup>
                </Dialog.Portal>
            </Dialog.Root>
        </div>
    );
}

function PayActionButton({
                             onPayClick,
                             isPaying,
                         }: {
    onPayClick: () => void;
    isPaying: boolean;
}) {
    return (
        <Button
            type="button"
            size="sm"
            disabled={isPaying}
            onClick={onPayClick}
            className="gap-1.5"
        >
            {isPaying ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
                <CreditCard className="h-3.5 w-3.5" />
            )}
            <span>{isPaying ? "Processing..." : "Pay Now"}</span>
        </Button>
    );
}

export function OrderPayments({
                                  orderId,
                                  payments,
                                  onSuccess,
                              }: OrderPaymentProps) {
    const safePayments = Array.isArray(payments) ? payments : [];
    const hasCompletedTransaction = safePayments.some((payment) =>
        isCompletedPaymentStatus(payment.status)
    );

    const trpc = useTRPC();
    const createPaymentMutation = useMutation(
        trpc.protected.order.createExistingOrderPayment.mutationOptions()
    );
    const verifyPaymentMutation = useMutation(
        trpc.protected.order.verifyPayment.mutationOptions()
    );

    const isPaying =
        createPaymentMutation.isPending || verifyPaymentMutation.isPending;

    const handlePayClick = async () => {
        const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        if (!key) {
            toast.error("Razorpay not configured");
            return;
        }
        if (typeof window === "undefined" || !window.Razorpay) {
            toast.error("Razorpay checkout SDK not loaded");
            return;
        }

        try {
            const razorpayOrder =
                await createPaymentMutation.mutateAsync(orderId);
            toast.success("Payment session initialized!");

            const paymentObj = new window.Razorpay({
                key,
                order_id: razorpayOrder.id,
                ...razorpayOrder,
                handler: async (response: RazorpayResponse) => {
                    try {
                        await verifyPaymentMutation.mutateAsync({
                            paymentId: response.razorpay_payment_id,
                            txnId: response.razorpay_order_id,
                            signature: response.razorpay_signature,
                        });
                        toast.success("Payment successful!");
                        onSuccess?.();
                    } catch (verifyErr) {
                        toast.error(
                            verifyErr instanceof Error
                                ? `Payment verification failed: ${verifyErr.message}`
                                : "Payment verification failed"
                        );
                    }
                },
            });

            paymentObj.open();
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? `Failed to initiate payment: ${err.message}`
                    : "Failed to initiate payment"
            );
        }
    };

    if (safePayments.length === 0) {
        return (
            <Card className="border-border/70 overflow-hidden shadow-sm">
                <CardHeader className="bg-muted/25 border-b pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-1">
                            <CardTitle className="text-base font-semibold">Payments</CardTitle>
                            <CardDescription className="text-xs">
                                Transaction history and payment receipts for this order
                            </CardDescription>
                        </div>
                        <PayActionButton onPayClick={handlePayClick} isPaying={isPaying} />
                    </div>
                </CardHeader>
                <CardContent className="pt-5">
                    <div className="border-border/70 bg-muted/15 flex flex-col items-center justify-center rounded-xl border border-dashed py-10 text-center">
                        <div className="bg-muted mb-3 rounded-full p-3">
                            <CreditCard className="text-muted-foreground h-6 w-6" />
                        </div>
                        <p className="text-foreground text-sm font-medium">
                            No completed transactions
                        </p>
                        <p className="text-muted-foreground mt-1 max-w-sm text-xs">
                            No payment records exist yet for this order. Complete a payment to
                            proceed.
                        </p>
                        <div className="mt-4">
                            <PayActionButton
                                onPayClick={handlePayClick}
                                isPaying={isPaying}
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            {!hasCompletedTransaction && (
                <div className="border-amber-500/30 bg-amber-500/10 flex flex-col justify-between gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center">
                    <div className="space-y-0.5">
                        <p className="text-foreground text-sm font-medium">
                            No completed transaction yet
                        </p>
                        <p className="text-muted-foreground text-xs">
                            Previous attempts are not completed. You can initiate a payment
                            now.
                        </p>
                    </div>
                    <PayActionButton onPayClick={handlePayClick} isPaying={isPaying} />
                </div>
            )}

            {safePayments.map((payment, index) => (
                <Card
                    key={payment.id}
                    className="border-border/70 overflow-hidden shadow-sm"
                >
                    <CardHeader className="bg-muted/25 border-b pb-4">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <CardTitle className="text-base font-semibold">
                                        Payment #{index + 1} · {String(payment.provider)}
                                    </CardTitle>
                                    <Badge variant={getStatusBadgeVariant(payment.status)}>
                                        {String(payment.status)}
                                    </Badge>
                                </div>
                                <CardDescription className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                    <span>Txn ID:</span>
                                    <code className="bg-muted rounded px-1.5 py-0.5 font-mono">
                                        {payment.txnId}
                                    </code>
                                    <span>•</span>
                                    <span className="text-foreground font-medium">
                    {payment.currency}
                  </span>
                                </CardDescription>
                            </div>

                            <div className="text-right">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Amount
                                </p>
                                <p className="text-foreground text-lg font-semibold tabular-nums">
                                    {formatAmount(payment.amount, payment.currency)}
                                </p>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-5 pt-5">
                        {/* Identifiers */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <CopyableValue label="Payment ID" value={payment.id} />
                            <CopyableValue label="Order ID" value={payment.orderId} />
                            <CopyableValue label="User ID" value={payment.userId} />
                            <CopyableValue
                                label="Provider Payment ID"
                                value={payment.providerPaymentId}
                            />
                        </div>

                        <Separator />

                        {/* Refund & Failure Details */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <div className="space-y-1">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Refunded Amount
                                </p>
                                <p className="text-sm font-medium tabular-nums">
                                    {formatAmount(payment.refundedAmount, payment.currency)}
                                </p>
                            </div>

                            <div className="space-y-1">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Refunded At
                                </p>
                                <p className="text-sm">{formatDate(payment.refundedAt)}</p>
                            </div>

                            <div className="space-y-1">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Failure Reason
                                </p>
                                <p
                                    className={
                                        payment.failureReason
                                            ? "text-destructive text-sm font-medium"
                                            : "text-muted-foreground text-sm"
                                    }
                                >
                                    {payment.failureReason ?? "—"}
                                </p>
                            </div>
                        </div>

                        <Separator />

                        {/* Timestamps & Raw Payload */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="space-y-1">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Paid At
                                </p>
                                <p className="text-sm">{formatDate(payment.paidAt)}</p>
                            </div>

                            <div className="space-y-1">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Created At
                                </p>
                                <p className="text-sm">{formatDate(payment.createdAt)}</p>
                            </div>

                            <div className="space-y-1">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Updated At
                                </p>
                                <p className="text-sm">{formatDate(payment.updatedAt)}</p>
                            </div>

                            <RawPayloadModal
                                txnId={payment.txnId}
                                rawPayload={payment.rawPayload}
                            />
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}