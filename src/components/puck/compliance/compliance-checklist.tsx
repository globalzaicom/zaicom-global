"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ComponentConfig } from "@puckeditor/core";
import {
  FileText,
  CheckCircle2,
  AlertCircle,
  FolderOpen,
  FileCode2,
  ClipboardCheck,
  HardDrive,
} from "lucide-react";

import { useTRPC } from "@/trpc/client";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type RequiredDocumentItem = {
  id: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  name: string;
  description: string | null;
  serviceId: string;
  mimeType: string;
  maxSizeBytes: number;
  isRequired: boolean;
};

export interface ComplianceCheckListProps {
  serviceId: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  filterMode?: "all" | "required" | "optional";
  columns?: 1 | 2 | 3;
  showMimeType?: boolean;
  showMaxSize?: boolean;
  showSummaryCounts?: boolean;
  footerNote?: string;
}

const GRID_CLASS: Record<1 | 2 | 3, string> = {
  1: "grid-cols-1 max-w-3xl mx-auto",
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
};

const MIME_LABELS: Record<string, string> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPG",
  "image/jpg": "JPG",
  "image/png": "PNG",
  "image/webp": "WEBP",
  "image/heic": "HEIC",
  "image/svg+xml": "SVG",
  "text/csv": "CSV",
  "text/plain": "TXT",
  "application/msword": "DOC",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "DOCX",
  "application/vnd.ms-excel": "XLS",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
  "application/zip": "ZIP",
};

function toHumanFormatLabel(rawMime: string): string {
  const normalized = rawMime.trim().toLowerCase();
  if (!normalized) return "";

  if (MIME_LABELS[normalized]) {
    return MIME_LABELS[normalized];
  }

  if (normalized === "*/*") {
    return "Any File";
  }

  if (normalized.endsWith("/*")) {
    const prefix = normalized.split("/")[0];
    return prefix ? `Any ${prefix.toUpperCase()}` : rawMime.trim();
  }

  const subtype = normalized.split("/")[1];
  if (!subtype) return rawMime.trim();

  const cleanSubtype = subtype.split("+")[0]?.replace(/^vnd\./, "") ?? subtype;
  const parts = cleanSubtype.split(".");
  const lastPart = parts[parts.length - 1] || cleanSubtype;

  return lastPart.toUpperCase();
}

function formatMimeTypes(mimeType: string): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];

  for (const part of mimeType.split(",")) {
    const label = toHumanFormatLabel(part);
    if (label && !seen.has(label)) {
      seen.add(label);
      labels.push(label);
    }
  }

  return labels;
}

function formatFileSize(bytes?: number | null): string | null {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) {
    return null;
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex++;
  }

  const formatted =
    unitIndex === 0
      ? String(Math.round(value))
      : value >= 10
        ? value.toFixed(1).replace(/\.0$/, "")
        : value.toFixed(2).replace(/\.?0+$/, "");

  return `${formatted} ${units[unitIndex]}`;
}

export function ComplianceCheckList({
  serviceId,
  eyebrow = "Document Checklist",
  title = "Required Compliance Documents",
  subtitle = "Keep these documents ready before starting your registration or compliance order.",
  filterMode = "all",
  columns = 2,
  showMimeType = true,
  showMaxSize = true,
  showSummaryCounts = true,
  footerNote = "All uploaded documents are linked to your order and reviewed during verification.",
}: ComplianceCheckListProps) {
  const trpc = useTRPC();
  const cleanServiceId = serviceId.trim();
  const [selectedFilter, setSelectedFilter] = useState<
    "all" | "required" | "optional"
  >(filterMode);

  const { data, isLoading, isError, refetch } = useQuery({
    ...trpc.public.document.getRequiredDocuments.queryOptions(cleanServiceId),
    enabled: cleanServiceId.length > 0,
  });

  const allDocs = (data ?? []) as RequiredDocumentItem[];

  const requiredCount = useMemo(
    () => allDocs.filter((doc) => doc.isRequired).length,
    [allDocs]
  );
  const optionalCount = useMemo(
    () => allDocs.filter((doc) => !doc.isRequired).length,
    [allDocs]
  );

  const visibleDocs = useMemo(() => {
    const activeFilter = filterMode !== "all" ? filterMode : selectedFilter;
    if (activeFilter === "required") {
      return allDocs.filter((doc) => doc.isRequired);
    }
    if (activeFilter === "optional") {
      return allDocs.filter((doc) => !doc.isRequired);
    }
    return allDocs;
  }, [allDocs, filterMode, selectedFilter]);

  return (
    <section
      id="documents"
      aria-labelledby="compliance-checklist-heading"
      className="relative w-full overflow-hidden bg-background px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
    >
      {/* Subtle Top-Center Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-64 w-[560px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl">
        {/* Centered Header */}
        <div className="mb-10 flex flex-col items-center space-y-3 text-center">
          {eyebrow && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1 text-[11px] font-semibold tracking-wider text-primary uppercase">
              <ClipboardCheck className="size-3.5" aria-hidden="true" />
              <span>{eyebrow}</span>
            </span>
          )}

          <h2
            id="compliance-checklist-heading"
            className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
          >
            {title}
          </h2>

          {subtitle && (
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {subtitle}
            </p>
          )}

          {/* Summary Counts */}
          {showSummaryCounts && allDocs.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Badge variant="secondary" className="rounded-full px-3 py-0.5 text-xs">
                Total: {allDocs.length}
              </Badge>
              <Badge variant="default" className="rounded-full px-3 py-0.5 text-xs">
                Required: {requiredCount}
              </Badge>
              {optionalCount > 0 && (
                <Badge variant="outline" className="rounded-full px-3 py-0.5 text-xs">
                  Optional: {optionalCount}
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Centered Pill Filter Tabs */}
        {filterMode === "all" && allDocs.length > 0 && (
          <div className="mb-8 flex justify-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-border/70 bg-muted/40 p-1">
              {(
                [
                  { id: "all", label: `All (${allDocs.length})` },
                  { id: "required", label: `Required (${requiredCount})` },
                  { id: "optional", label: `Optional (${optionalCount})` },
                ] as const
              ).map((tab) => {
                const isActive = selectedFilter === tab.id;
                return (
                  <Button
                    key={tab.id}
                    type="button"
                    size="sm"
                    variant={isActive ? "default" : "ghost"}
                    onClick={() => setSelectedFilter(tab.id)}
                    className={cn(
                      "rounded-full px-4 text-xs font-semibold transition-all sm:text-sm",
                      !isActive && "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </Button>
                );
              })}
            </div>
          </div>
        )}

        {/* States */}
        {!cleanServiceId ? (
          <div className="mx-auto flex max-w-2xl flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ClipboardCheck className="size-5" aria-hidden="true" />
            </div>
            <p className="text-base font-semibold text-foreground">
              Compliance Checklist
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter a <strong>Service ID</strong> in the Puck inspector to load
              required documents.
            </p>
          </div>
        ) : isLoading ? (
          <div className={cn("grid w-full gap-4 sm:gap-5", GRID_CLASS[columns])}>
            {Array.from({ length: columns === 3 ? 3 : 4 }).map((_, idx) => (
              <Card
                key={idx}
                className="w-full animate-pulse rounded-2xl border-border/60"
              >
                <CardHeader className="space-y-3 pb-3">
                  <div className="flex items-center justify-between">
                    <div className="h-10 w-10 rounded-xl bg-muted" />
                    <div className="h-5 w-20 rounded-full bg-muted" />
                  </div>
                  <div className="h-5 w-2/3 rounded bg-muted" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="h-4 w-full rounded bg-muted/70" />
                  <div className="h-4 w-4/5 rounded bg-muted/50" />
                  <div className="h-6 w-1/2 rounded bg-muted/40" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : isError ? (
          <div className="mx-auto flex max-w-xl flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle className="size-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              Failed to load document checklist
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Something went wrong while fetching required documents for this
              service.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              className="mt-4 rounded-full px-5"
            >
              Try again
            </Button>
          </div>
        ) : visibleDocs.length === 0 ? (
          <div className="mx-auto flex max-w-2xl flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <FolderOpen className="size-5" aria-hidden="true" />
            </div>
            <p className="text-base font-semibold text-foreground">
              No documents found
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              No compliance documents match the selected filter for this service.
            </p>
          </div>
        ) : (
          <>
            <div className={cn("grid w-full gap-4 sm:gap-5", GRID_CLASS[columns])}>
              {visibleDocs.map((doc) => {
                const formatLabels = formatMimeTypes(doc.mimeType);
                const maxSizeLabel = formatFileSize(doc.maxSizeBytes);
                const hasMetaRow =
                  (showMimeType && formatLabels.length > 0) ||
                  (showMaxSize && Boolean(maxSizeLabel));

                return (
                  <Card
                    key={doc.id}
                    className="group flex w-full flex-col justify-between rounded-2xl border border-border/70 bg-card shadow-2xs transition-all duration-200 hover:border-primary/35 hover:shadow-xs"
                  >
                    <CardHeader className="space-y-3.5 pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                          <FileText className="size-5" aria-hidden="true" />
                        </div>

                        <Badge
                          variant={doc.isRequired ? "default" : "secondary"}
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                        >
                          {doc.isRequired ? "Required" : "Optional"}
                        </Badge>
                      </div>

                      <CardTitle className="text-base font-bold leading-snug text-foreground">
                        {doc.name}
                      </CardTitle>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                        {doc.description ||
                          "Provide a clear, legible copy of this document for verification."}
                      </CardDescription>

                      {hasMetaRow && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3.5">
                          {showMimeType && formatLabels.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="mr-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <FileCode2 className="size-3.5" aria-hidden="true" />
                                <span>Formats:</span>
                              </span>
                              {formatLabels.map((label, idx) => (
                                <Badge
                                  key={idx}
                                  variant="outline"
                                  className="rounded-md px-2 py-0.5 text-[11px] font-medium"
                                >
                                  {label}
                                </Badge>
                              ))}
                            </div>
                          )}

                          {showMaxSize && maxSizeLabel && (
                            <Badge
                              variant="outline"
                              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium tabular-nums"
                              title={`${doc.maxSizeBytes.toLocaleString()} bytes`}
                            >
                              <HardDrive
                                className="size-3 text-muted-foreground"
                                aria-hidden="true"
                              />
                              <span>Max {maxSizeLabel}</span>
                            </Badge>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {footerNote && (
              <div className="mx-auto mt-8 flex max-w-3xl items-center justify-center gap-2.5 rounded-full border border-border/60 bg-muted/35 px-5 py-2.5 text-center text-xs text-muted-foreground sm:text-sm">
                <CheckCircle2
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{footerNote}</span>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export const ComplianceCheckListBlock: ComponentConfig<ComplianceCheckListProps> = {
  label: "Compliance Checklist",
  fields: {
    serviceId: {
      type: "text",
      label: "Service ID",
    },
    eyebrow: {
      type: "text",
      label: "Eyebrow Label",
    },
    title: {
      type: "text",
      label: "Section Title",
    },
    subtitle: {
      type: "textarea",
      label: "Subtitle",
    },
    filterMode: {
      type: "select",
      label: "Document Filter",
      options: [
        { label: "All (with user filter tabs)", value: "all" },
        { label: "Required Only", value: "required" },
        { label: "Optional Only", value: "optional" },
      ],
    },
    columns: {
      type: "select",
      label: "Grid Columns",
      options: [
        { label: "1 Column", value: 1 },
        { label: "2 Columns", value: 2 },
        { label: "3 Columns", value: 3 },
      ],
    },
    showMimeType: {
      type: "radio",
      label: "Show Accepted Formats",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    showMaxSize: {
      type: "radio",
      label: "Show Max File Size",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    showSummaryCounts: {
      type: "radio",
      label: "Show Document Count Badges",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    footerNote: {
      type: "text",
      label: "Footer Note",
    },
  },
  defaultProps: {
    serviceId: "",
    eyebrow: "Document Checklist",
    title: "Required Compliance Documents",
    subtitle:
      "Keep these documents ready before starting your registration or compliance order.",
    filterMode: "all",
    columns: 2,
    showMimeType: true,
    showMaxSize: true,
    showSummaryCounts: true,
    footerNote:
      "All uploaded documents are linked to your order and reviewed during verification.",
  },
  render: (props) => <ComplianceCheckList {...props} />,
};