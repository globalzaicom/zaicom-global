"use client";

import { useMemo, useState } from "react";
import type { OrderRouterOutputs } from "@/server/api/routers/protected/order";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CheckIcon,
  ClockIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  Loader2Icon,
  UserIcon,
  XIcon,
} from "lucide-react";
import { CreateStatusForm } from "@/components/status/create-status-form";

type HistoryItem =
    OrderRouterOutputs["getOrderTotalDetailsByOrderNumber"]["history"][number];

type StatusDocument = NonNullable<HistoryItem["document"]>;

export type OrderState =
    | "PLACED"
    | "PAID"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "CANCELLED";

const STATUS_LABELS: Record<OrderState, string> = {
  PLACED: "Placed",
  PAID: "Paid",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

interface OrderStatusProps {
  orderId: string;
  statuses: OrderRouterOutputs["getOrderTotalDetailsByOrderNumber"]["history"];
  currentStatus?: OrderState;
  onStatusUpdated?: () => void;
  onViewDocument?: (doc: StatusDocument, url: string) => Promise<void> | void;
  onDownloadDocument?: (
      doc: StatusDocument,
      url: string | null
  ) => Promise<void> | void;
  canChangeStatus?: boolean;
}

function formatStatusLabel(status: string): string {
  if (status in STATUS_LABELS) {
    return STATUS_LABELS[status as OrderState];
  }
  return status
      .toLowerCase()
      .split("_")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
}

function getStatusBadgeVariant(
    status: string
): "default" | "secondary" | "destructive" | "outline" {
  switch (status.toUpperCase()) {
    case "COMPLETED":
    case "PAID":
      return "default";
    case "CANCELLED":
    case "FAILED":
    case "REFUNDED":
      return "destructive";
    case "IN_PROGRESS":
    case "PROCESSING":
    case "PLACED":
      return "secondary";
    default:
      return "outline";
  }
}

function formatDateTime(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getDocumentUrl(doc: StatusDocument): string | null {
  const baseUrl = process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.replace(/\/+$/, "");
  if (!baseUrl || !doc.key) return null;
  const cleanKey = doc.key.replace(/^\/+/, "");
  return `${baseUrl}/${cleanKey}`;
}

export function OrderStatus({
                              orderId,
                              statuses,
                              currentStatus,
                              onStatusUpdated,
                              onViewDocument,
                              onDownloadDocument,
                              canChangeStatus = false,
                            }: OrderStatusProps) {
  const orderedHistory = useMemo(() => {
    return [...statuses].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [statuses]);

  const latestEntry = orderedHistory.at(-1);
  const activeStatus =
      currentStatus ?? latestEntry?.status ?? "PLACED";

  const [selectedId, setSelectedId] = useState<string | null>(
      () => latestEntry?.id ?? null
  );
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const resolvedSelectedId = useMemo(() => {
    if (selectedId && orderedHistory.some((item) => item.id === selectedId)) {
      return selectedId;
    }
    return latestEntry?.id ?? null;
  }, [selectedId, orderedHistory, latestEntry]);

  const handleView = async (doc: StatusDocument) => {
    const url = getDocumentUrl(doc);
    if (!url) return;

    if (onViewDocument) {
      await onViewDocument(doc, url);
      return;
    }

    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleDownload = async (doc: StatusDocument) => {
    const url = getDocumentUrl(doc);

    try {
      setDownloadingId(doc.id);

      if (onDownloadDocument) {
        await onDownloadDocument(doc, url);
        return;
      }

      if (!url) return;

      const fileName =
          "fileName" in doc && doc.fileName
              ? doc.fileName
              : "name" in doc && doc.name
                  ? doc.name
                  : "download";

      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Failed to fetch file");

        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(blobUrl);
      } catch {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    } finally {
      setDownloadingId(null);
    }
  };

  return (
      <div className="w-full space-y-6">
        {/* Toolbar: Current Badge + CreateStatusForm Dialog Trigger */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-border/60 bg-muted/25 px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Current Stage
          </span>
            <Badge variant={getStatusBadgeVariant(String(activeStatus))}>
              {formatStatusLabel(String(activeStatus))}
            </Badge>
          </div>

          {canChangeStatus && (
              <CreateStatusForm orderId={orderId} onSuccess={onStatusUpdated} />
          )}
        </div>

        {orderedHistory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/70 bg-muted/15 py-8 text-center">
              <p className="text-sm text-muted-foreground">
                No status updates recorded yet.
              </p>
            </div>
        ) : (
            <div className="flex flex-col">
              {orderedHistory.map((item, index) => {
                const stepNumber = index + 1;
                const itemState = String(item.status).toUpperCase();
                const isLast = index === orderedHistory.length - 1;
                const isSelected = item.id === resolvedSelectedId;
                const isCancelled = itemState === "CANCELLED";
                const isDone =
                    !isCancelled &&
                    (!isLast || itemState === "COMPLETED" || itemState === "PAID");

                const doc = item.document;
                const docUrl = doc ? getDocumentUrl(doc) : null;
                const docLabel =
                    doc && "name" in doc && doc.name
                        ? doc.name
                        : doc && "fileName" in doc && doc.fileName
                            ? doc.fileName
                            : "Attachment";
                const changedBy = item.changedBy;

                return (
                    <div key={item.id} className="group flex gap-3.5 sm:gap-4">
                      {/* Left column: Step indicator + vertical connector */}
                      <div className="flex flex-col items-center">
                        <button
                            type="button"
                            onClick={() => setSelectedId(item.id)}
                            aria-label={`Select step ${stepNumber}: ${formatStatusLabel(String(item.status))}`}
                            className={cn(
                                "flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-all",
                                isCancelled
                                    ? "border-destructive bg-destructive text-destructive-foreground shadow-xs"
                                    : isDone
                                        ? "border-emerald-500 bg-emerald-500 text-white shadow-xs"
                                        : isSelected
                                            ? "border-primary bg-primary text-primary-foreground ring-4 ring-primary/15"
                                            : "border-border bg-background text-muted-foreground group-hover:border-primary/50"
                            )}
                        >
                          {isCancelled ? (
                              <XIcon className="size-3.5 stroke-[2.5]" />
                          ) : isDone ? (
                              <CheckIcon className="size-3.5 stroke-[2.5]" />
                          ) : isLast ? (
                              <ClockIcon className="size-3.5" />
                          ) : (
                              stepNumber
                          )}
                        </button>

                        {!isLast && (
                            <div
                                aria-hidden="true"
                                className={cn(
                                    "my-1 w-0.5 flex-1 min-h-6 rounded-full",
                                    isCancelled
                                        ? "bg-destructive/30"
                                        : isDone
                                            ? "bg-emerald-500/70"
                                            : "bg-border"
                                )}
                            />
                        )}
                      </div>

                      {/* Right column: Milestone card */}
                      <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedId(item.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedId(item.id);
                            }
                          }}
                          className={cn(
                              "mb-3.5 flex-1 cursor-pointer rounded-xl border p-4 transition-all last:mb-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              isSelected
                                  ? "border-primary/40 bg-muted/40 shadow-xs"
                                  : "border-border/70 bg-card hover:border-border hover:bg-muted/20"
                          )}
                      >
                        <div className="flex flex-col justify-between gap-1.5 sm:flex-row sm:items-center">
                          <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {formatStatusLabel(String(item.status))}
                      </span>
                            {isLast && (
                                <Badge
                                    variant="outline"
                                    className={cn(
                                        "h-5 px-2 text-[10px] font-medium",
                                        isCancelled
                                            ? "border-destructive/30 bg-destructive/10 text-destructive"
                                            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                    )}
                                >
                                  Latest
                                </Badge>
                            )}
                          </div>

                          <span className="text-xs text-muted-foreground tabular-nums">
                      {formatDateTime(item.createdAt)}
                    </span>
                        </div>

                        {item.note && (
                            <p className="mt-2 rounded-lg bg-muted/40 px-3 py-2 text-sm leading-relaxed text-muted-foreground">
                              {item.note}
                            </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <UserIcon className="size-3.5 shrink-0 text-muted-foreground/80" />
                      <span>
                        Changed by{" "}
                        <strong className="font-medium text-foreground">
                          {changedBy && "name" in changedBy && changedBy.name
                              ? changedBy.name
                              : "System / Webhook"}
                        </strong>
                        {changedBy && "role" in changedBy && changedBy.role
                            ? ` (${changedBy.role})`
                            : ""}
                      </span>
                    </span>

                          {item.documentId && !doc && (
                              <span>
                        Document ID{" "}
                                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                          {item.documentId}
                        </code>
                      </span>
                          )}
                        </div>

                        {doc && (
                            <div className="mt-3 flex flex-col justify-between gap-2.5 rounded-lg border border-border/70 bg-background/90 px-3 py-2.5 sm:flex-row sm:items-center">
                              <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <FileTextIcon className="size-4" />
                        </span>
                                <span className="truncate text-xs font-medium text-foreground">
                          {docLabel}
                        </span>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 px-2.5 text-xs"
                                    disabled={!docUrl}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void handleView(doc);
                                    }}
                                >
                                  <ExternalLinkIcon className="mr-1 size-3" />
                                  View
                                </Button>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 px-2.5 text-xs"
                                    disabled={downloadingId === doc.id || !docUrl}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void handleDownload(doc);
                                    }}
                                >
                                  {downloadingId === doc.id ? (
                                      <Loader2Icon className="mr-1 size-3 animate-spin" />
                                  ) : (
                                      <DownloadIcon className="mr-1 size-3" />
                                  )}
                                  {downloadingId === doc.id ? "Saving..." : "Download"}
                                </Button>
                              </div>
                            </div>
                        )}
                      </div>
                    </div>
                );
              })}
            </div>
        )}
      </div>
  );
}