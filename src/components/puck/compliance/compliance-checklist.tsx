"use client";

import { useId, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ComponentConfig } from "@puckeditor/core";
import {
  FileText,
  Info,
  AlertCircle,
  FolderOpen,
  Files, FileImage,
  ClipboardCheck,
  HardDrive,
} from "lucide-react";

import { useTRPC } from "@/trpc/client";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";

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
  2: "grid-cols-1 @[40rem]:grid-cols-2",
  3: "grid-cols-1 @[40rem]:grid-cols-2 @[60rem]:grid-cols-3",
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
  title = "Documents you’ll need",
  subtitle = "Gather the required documents before you apply. Include optional documents only if they apply to you.",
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
  >("all");

  const { data, isLoading, isError, refetch } = useQuery({
    ...trpc.public.document.getRequiredDocuments.queryOptions(cleanServiceId),
    enabled: cleanServiceId.length > 0,
  });

  const allDocs = useMemo(() => (data ?? []) as RequiredDocumentItem[], [data]);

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

  const headingId = useId();
  const filters = [
    { id: "all", label: "All", count: allDocs.length },
    { id: "required", label: "Required", count: requiredCount },
    { id: "optional", label: "Optional", count: optionalCount },
  ] as const;

  return (
    <section
      id="documents"
      aria-labelledby={headingId}
      className="@container mx-auto max-w-7xl px-4 py-16 text-foreground [overflow-wrap:anywhere] sm:px-6 lg:px-8 lg:py-24"
    >
      <div className={columns === 1 ? "mx-auto max-w-3xl" : ""}>
        <header className="relative isolate flex items-center justify-between gap-6 overflow-hidden rounded-3xl bg-[#082e28] p-6 text-white @[34rem]:p-9 @[56rem]:px-12 @[56rem]:py-10">
          <div className="max-w-2xl">
            {eyebrow && (
              <p className="mb-4 flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-[#b9f5cc] uppercase">
                <ClipboardCheck aria-hidden className="size-4 shrink-0" />
                {eyebrow}
              </p>
            )}
            <h2 id={headingId} className="text-3xl leading-[1.1] font-semibold tracking-tight text-balance @[34rem]:text-4xl @[56rem]:text-5xl">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-4 max-w-xl text-sm leading-6 text-emerald-50/80 @[34rem]:text-base">
                {subtitle}
              </p>
            )}
          </div>
          <svg aria-hidden="true" viewBox="0 0 240 160" fill="none"
            className="hidden w-1/4 max-w-60 shrink-0 overflow-visible @[42rem]:block">
            {[96, 120, 144, 168, 192, 216].map((r) => (
              <circle key={r} cx="135" cy="90" r={r} stroke="#a4efc8" opacity=".12" />
            ))}
            <g transform="rotate(-7 120 80)">
              <path d="M40 126V40Q40 30 50 30H91L107 46H186Q196 46 196 56V126Z" fill="#43aa83" />
              <rect x="67" y="28" width="106" height="99" rx="7" fill="#b8ead4" transform="rotate(-7 67 28)" />
              <rect x="84" y="10" width="95" height="113" rx="7" fill="#f6fff9" transform="rotate(9 84 10)" />
              <path d="M99 34L150 42M97 46L139 53" stroke="#73b5a0" strokeWidth="5" strokeLinecap="round" />
              <path d="M40 126L30 70Q28 60 40 60H194Q206 60 208 72L217 126Q219 139 207 139H55Q42 139 40 126" fill="#bbf4ce" />
              <path d="M52 82H89" stroke="#36856a" strokeWidth="6" strokeLinecap="round" />
            </g>
            <circle cx="194" cy="119" r="28" fill="#0b624e" stroke="#e1ffeb" strokeWidth="4" />
            <path d="M182 119L190 127L206 110" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </header>

        {allDocs.length > 0 && !isError && filterMode === "all" && (
          <div role="group" aria-label="Filter documents" className="mt-5 flex flex-wrap gap-x-4 border-b border-border @[30rem]:gap-x-8">
            {filters.map(({ id, label, count }) => (
              <button
                key={id}
                type="button"
                aria-pressed={selectedFilter === id}
                onClick={() => setSelectedFilter(id)}
                className="flex min-h-12 cursor-pointer items-center gap-1.5 border-b-2 border-transparent py-3 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 aria-pressed:border-emerald-700 aria-pressed:text-emerald-800 @[24rem]:text-sm dark:aria-pressed:border-emerald-300 dark:aria-pressed:text-emerald-300"
              >
                {label}
                {showSummaryCounts && (
                  <span className="rounded-full bg-current/10 px-1.5 py-0.5 text-xs tabular-nums">{count}</span>
                )}
              </button>
            ))}
          </div>
        )}
        {filterMode !== "all" && showSummaryCounts && !!allDocs.length && (
          <p className="mt-6 text-sm font-medium text-muted-foreground">
            {requiredCount} required · {optionalCount} optional · {allDocs.length} total
          </p>
        )}

        <div className="mt-6" aria-live="polite">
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
              <ul role="list" className={`grid w-full gap-5 ${GRID_CLASS[columns]}`}>
                {visibleDocs.map((doc) => {
                  const formats = showMimeType ? formatMimeTypes(doc.mimeType ?? "") : [];
                  const size = showMaxSize ? formatFileSize(doc.maxSizeBytes) : null;
                  const Icon = formats.length === 1 && formats[0] === "PDF"
                    ? FileText
                    : formats.some((label) => ["PNG", "JPG", "WEBP", "HEIC"].includes(label))
                      ? FileImage
                      : Files;
                  return (
                    <li key={doc.id} className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-[0_4px_16px_-10px_rgba(8,46,40,0.18)] @[36rem]:p-6">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <span className="grid size-11 place-items-center rounded-xl bg-[#eef8f2] text-emerald-800 dark:bg-emerald-300/10 dark:text-emerald-200">
                          <Icon aria-hidden className="size-5" />
                        </span>
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${doc.isRequired
                          ? "bg-[#e1f7e9] text-emerald-900 dark:bg-emerald-300/15 dark:text-emerald-200"
                          : "bg-muted text-muted-foreground"}`}>
                          <span className={`size-1.5 rounded-full ${doc.isRequired ? "bg-current" : "border border-current"}`} />
                          {doc.isRequired ? "Required" : "Optional"}
                        </span>
                      </div>
                      <h3 className="text-lg leading-6 font-semibold tracking-tight">{doc.name}</h3>
                      <p className="mt-2 grow text-sm leading-6 whitespace-pre-line text-muted-foreground">
                        {doc.description || "Provide a clear, readable copy of this document."}
                      </p>
                      {(formats.length > 0 || size) && (
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs font-medium text-muted-foreground">
                          {!!formats.length && (
                            <div className="flex flex-wrap gap-1.5">
                              <span className="sr-only">Accepted formats</span>
                              {formats.map((label) => (
                                <span key={label} className="rounded-md border border-border px-2 py-1 text-[11px] font-semibold tracking-wide">{label}</span>
                              ))}
                            </div>
                          )}
                          {size && (
                            <span className="inline-flex items-center gap-1.5 tabular-nums" title={`${doc.maxSizeBytes.toLocaleString()} bytes`}>
                              <HardDrive aria-hidden className="size-3.5" />
                              Max {size}
                            </span>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {footerNote && (
                <p className="mt-6 flex items-start gap-3 rounded-xl bg-[#f1f8f4] px-5 py-4 text-sm leading-6 text-[#31594c] dark:bg-emerald-300/10 dark:text-emerald-100">
                  <Info aria-hidden className="mt-1 size-4 shrink-0" />
                  {footerNote}
                </p>
              )}
            </>
          )}
        </div>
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
    title: "Documents you’ll need",
    subtitle:
      "Gather the required documents before you apply. Include optional documents only if they apply to you.",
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