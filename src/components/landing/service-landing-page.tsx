"use client";

import { useId, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import { Brand, phone } from "@/components/landing/brand";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Phone,
  Receipt,
  FileText,
  Info,
  AlertCircle,
  FolderOpen,
  Files,
  FileImage,
  ListChecks,
  HardDrive,
} from "lucide-react";

import { useTRPC } from "@/trpc/client";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

export type ServiceBySlugPayload = {
  id: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  name: string;
  description: string | null;
  categoryId: string | null;
  slug: string;
  isActive: boolean;
};

export interface ServiceLandingPageProps {
  slug: string;
  imageSrc?: string;
  process?: ComplianceProcessStepsProps;
  role?: "user" | "admin" | "merchant";
}

export function ServiceLandingPage(props: ServiceLandingPageProps) {
  return (
    <>
      <ServiceContent {...props} />
      <Footer />
    </>
  );
}

export default ServiceLandingPage;

function ServiceContent({
  slug,
  imageSrc = "",
  process,
  role = "user",
}: ServiceLandingPageProps) {
  const trpc = useTRPC();
  const cleanSlug = slug.trim();
  const hasSlug = Boolean(cleanSlug);
  const { data, isLoading, isError, refetch } = useQuery({
    ...trpc.public.service.getServiceBySlug.queryOptions(cleanSlug),
    enabled: hasSlug,
  });

  const service = hasSlug
    ? (data as ServiceBySlugPayload | null | undefined)
    : null;

  if (hasSlug && isLoading) {
    return (
      <section className="relative overflow-hidden bg-background pt-10 pb-8 md:pt-14 md:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
          <div className="lg:col-span-6 animate-pulse space-y-5">
            <div className="h-6 w-52 rounded-md bg-muted" />
            <div className="h-12 w-full max-w-md rounded-lg bg-muted" />
            <div className="h-12 w-3/4 max-w-sm rounded-lg bg-muted" />
            <div className="h-5 w-full max-w-lg rounded bg-muted/80" />
            <div className="flex gap-3 pt-1">
              <div className="h-10 w-36 rounded-full bg-muted" />
              <div className="h-10 w-36 rounded-full bg-muted/70" />
            </div>
          </div>
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="h-[260px] sm:h-[320px] lg:h-[340px] w-full max-w-[540px] animate-pulse rounded-tl-[120px] sm:rounded-tl-[160px] rounded-tr-[32px] sm:rounded-tr-[40px] bg-muted/60" />
          </div>
        </div>
      </section>
    );
  }

  if (hasSlug && isError) {
    return (
      <section className="border-y border-destructive/30 bg-destructive/5 w-full px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-lg font-semibold text-foreground">
            Failed to load service details
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Please try again in a moment.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            className="mt-4 rounded-full"
          >
            Try again
          </Button>
        </div>
      </section>
    );
  }

  if (!hasSlug || !service?.id || !service.slug) {
    return (
      <section className="border-y border-border bg-muted/20 w-full px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-lg font-semibold text-foreground">
            Service not found
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            <Link href="/services" className="underline">
              Browse services
            </Link>
          </p>
        </div>
      </section>
    );
  }

  const orderHref = `/services/${encodeURIComponent(service.slug)}/order`;
  return (
    <main className="bg-background text-foreground [overflow-wrap:anywhere]">
      <ComplianceHero
        service={service}
        showProcess={!process?.steps?.every((step) => !step?.title?.trim())}
        imageSrc={imageSrc}
        orderHref={orderHref}
      />
      <ComplianceCheckList
        columns={3}
        key={service.id}
        serviceId={service.id}
      />
      <div id="process" className="scroll-mt-20 bg-[#f4f9f6] dark:bg-[#0b241f]">
        <ComplianceProcessSteps
          ctaLabel="View pricing"
          ctaHref="#pricing"
          {...process}
        />
      </div>
      <div id="pricing" className="scroll-mt-20 py-12 lg:py-20">
        <ServicePricingCard
          role={role}
          serviceId={service.id}
          orderHref={service.isActive ? orderHref : undefined}
        />
      </div>
    </main>
  );
}

function ComplianceHero({
  service,
  imageSrc,
  showProcess,
  orderHref,
}: {
  service: ServiceBySlugPayload;
  imageSrc: string;
  showProcess: boolean;
  orderHref: string;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-[#073d34] text-white">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_65%,#146450,transparent_55%)]"
      />
      <div className="mx-auto grid max-w-7xl items-center gap-5 px-5 pt-10 sm:px-6 md:grid-cols-[1.25fr_1fr] md:py-14 lg:px-8 lg:py-16">
        <div className="min-w-0">
          <Link
            href="/services"
            className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[.17em] text-[#b4ecd3] hover:text-white"
          >
            <span className="h-px w-8 bg-[#f4c671]" /> Zaicom Global services
          </Link>
          <h1 className="mt-5 max-w-2xl text-balance font-serif text-[clamp(2.65rem,5.5vw,5.1rem)] leading-[1.03] tracking-[-.045em]">
            {service.name}
          </h1>
          {service.description && (
            <p className="mt-5 max-w-xl whitespace-pre-line text-base leading-7 text-[#d0e6de] lg:text-lg lg:leading-8">
              {service.description}
            </p>
          )}
          {!service.isActive && (
            <p className="mt-6 text-amber-200">
              Applications are currently closed.
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-3 text-sm font-semibold">
            {service.isActive && (
              <Link
                href={orderHref}
                className="inline-flex min-h-12 items-center justify-center gap-4 rounded-full bg-[#cdf6b5] px-6 text-[#083c31] transition-colors hover:bg-white max-sm:grow"
              >
                Start application <ArrowRight size={17} aria-hidden />
              </Link>
            )}
            <a
              href="#pricing"
              className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full border border-white/35 px-5 transition-colors hover:bg-white/10 max-sm:grow"
            >
              View pricing <ArrowDown size={16} aria-hidden />
            </a>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm text-emerald-50">
            <a
              href="#documents"
              className="inline-flex items-center gap-2 hover:underline"
            >
              <ListChecks size={17} aria-hidden />
              View documents
            </a>
            {showProcess && (
              <a
                href="#process"
                className="inline-flex items-center gap-2 hover:underline"
              >
                How it works <ArrowDown size={14} aria-hidden />
              </a>
            )}
          </div>
        </div>
        <div
          className="relative mx-auto aspect-[5/4] w-full max-w-[310px] md:max-w-[510px]"
          aria-hidden
        >
          {imageSrc.trim() ? (
            <Image
              src={imageSrc.trim()}
              alt=""
              fill
              preload
              sizes="(min-width:768px) 45vw,310px"
              className="rounded-3xl object-contain"
            />
          ) : (
            <FilingIllustration />
          )}
        </div>
      </div>
    </section>
  );
}

function FilingIllustration() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 500 400" className="size-full" fill="none" aria-hidden>
      <defs>
        <linearGradient id={id + "folder"} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#cff9be" />
          <stop offset="1" stopColor="#69caa4" />
        </linearGradient>
      </defs>
      {[142, 164, 186].map((r) => (
        <circle
          key={r}
          cx="256"
          cy="200"
          r={r}
          stroke="#b6ffd8"
          strokeOpacity=".17"
        />
      ))}
      <g transform="rotate(-9 245 220)">
        <path
          d="M94 302V120Q94 104 110 104H191L216 130H387Q403 130 403 146V302Z"
          fill="#50b696"
        />
        <rect
          x="151"
          y="62"
          width="221"
          height="242"
          rx="12"
          fill="#f6ca7e"
          transform="rotate(15 260 180)"
        />
        <rect x="137" y="48" width="217" height="243" rx="12" fill="#fffdf5" />
        <path
          d="M158 79H231"
          stroke="#145447"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M158 98H272"
          stroke="#b3cec5"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {[126, 157, 188].map((y, i) => (
          <g key={y} transform={`translate(158 ${y})`}>
            <rect width="16" height="16" rx="4" fill="#c6efdd" />
            <path
              d="M4 8L7 11L13 4"
              stroke="#04765c"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d={`M30 8H${i === 1 ? 139 : 163}`}
              stroke="#91b6aa"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
        ))}
        <path
          d="M87 205Q84 190 100 190H188L211 211H401Q416 211 418 227L429 312Q431 328 414 328H121Q106 328 104 313Z"
          fill={`url(#${id}folder)`}
          stroke="#e3ffdb"
          strokeWidth="2"
        />
        <path
          d="M131 236H187"
          stroke="#27886f"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(367 282) rotate(9)">
        <path
          d="M-38 24L-52 87L-17 73L0 94L13 38L31 87L49 65L70 74L46 10Z"
          fill="#f6c36f"
        />
        <circle r="61" fill="#ffdb93" />
        <circle r="52" fill="#0c5748" />
        <circle r="45" stroke="#ffdf9e" strokeDasharray="2 5" strokeWidth="2" />
        <path
          d="M-22 1L-7 16L23 -16"
          stroke="#f9ffd7"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {[
        [66, 114, 1],
        [414, 70, 0.75],
        [451, 158, 0.5],
        [64, 312, 0.5],
      ].map(([x, y, k]) => (
        <path
          key={x}
          transform={`translate(${x} ${y}) scale(${k})`}
          d="M0 -21Q2 -2 18 0Q2 2 0 21Q-2 2 -18 0Q-2 -2 0 -21"
          fill="#ffdd95"
        />
      ))}
    </svg>
  );
}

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
  subtitle = "Have these files ready before you apply. Add optional documents only if they apply to you.",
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
    [allDocs],
  );
  const optionalCount = useMemo(
    () => allDocs.filter((doc) => !doc.isRequired).length,
    [allDocs],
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
      className="@container scroll-mt-20 mx-auto max-w-7xl px-4 py-16 text-foreground [overflow-wrap:anywhere] sm:px-6 lg:px-8 lg:py-18"
    >
      <div className={columns === 1 ? "mx-auto max-w-3xl" : ""}>
        <header>
          {eyebrow && (
            <p className="mb-3 text-xs font-bold uppercase tracking-[.16em] text-emerald-700 dark:text-emerald-300">
              {eyebrow}
            </p>
          )}
          <h2
            id={headingId}
            className="font-serif text-4xl tracking-tight sm:text-5xl"
          >
            {title}
          </h2>
          {subtitle && (
            <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">
              {subtitle}
            </p>
          )}
        </header>
        {allDocs.length > 0 && !isError && filterMode === "all" && (
          <div
            role="group"
            aria-label="Filter documents"
            className="mt-5 flex flex-wrap gap-x-4 border-b border-border @[30rem]:gap-x-8"
          >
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
                  <span className="rounded-full bg-current/10 px-1.5 py-0.5 text-xs tabular-nums">
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        {filterMode !== "all" && showSummaryCounts && !!allDocs.length && (
          <p className="mt-6 text-sm font-medium text-muted-foreground">
            {requiredCount} required · {optionalCount} optional ·{" "}
            {allDocs.length} total
          </p>
        )}

        <div className="mt-6" aria-live="polite">
          {isLoading ? (
            <div
              className={cn("grid w-full gap-4 sm:gap-5", GRID_CLASS[columns])}
            >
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
                No compliance documents match the selected filter for this
                service.
              </p>
            </div>
          ) : (
            <>
              <ul
                role="list"
                className={`grid w-full gap-4 ${GRID_CLASS[columns]}`}
              >
                {visibleDocs.map((doc) => {
                  const formats = showMimeType
                    ? formatMimeTypes(doc.mimeType ?? "")
                    : [];
                  const size = showMaxSize
                    ? formatFileSize(doc.maxSizeBytes)
                    : null;
                  const Icon =
                    formats.length === 1 && formats[0] === "PDF"
                      ? FileText
                      : formats.some((label) =>
                            ["PNG", "JPG", "WEBP", "HEIC"].includes(label),
                          )
                        ? FileImage
                        : Files;
                  return (
                    <li
                      key={doc.id}
                      className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 text-card-foreground transition-colors hover:border-emerald-600/50"
                    >
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <span className="grid size-9 place-items-center rounded-xl bg-[#eef8f2] text-emerald-800 dark:bg-emerald-300/10 dark:text-emerald-200">
                          <Icon aria-hidden className="size-5" />
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                            doc.isRequired
                              ? "bg-[#e1f7e9] text-emerald-900 dark:bg-emerald-300/15 dark:text-emerald-200"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${doc.isRequired ? "bg-current" : "border border-current"}`}
                          />
                          {doc.isRequired ? "Required" : "Optional"}
                        </span>
                      </div>
                      <h3 className="text-lg leading-6 font-semibold tracking-tight">
                        {doc.name}
                      </h3>
                      <p className="mt-2 grow text-sm leading-6 whitespace-pre-line text-muted-foreground">
                        {doc.description ||
                          "Provide a clear, readable copy of this document."}
                      </p>
                      {(formats.length > 0 || size) && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs font-medium text-muted-foreground">
                          {!!formats.length && (
                            <div className="flex flex-wrap gap-1.5">
                              <span className="sr-only">Accepted formats</span>
                              {formats.map((label) => (
                                <span
                                  key={label}
                                  className="rounded-md bg-muted px-2 py-1 text-[11px] font-semibold tracking-wide"
                                >
                                  {label}
                                </span>
                              ))}
                            </div>
                          )}
                          {size && (
                            <span
                              className="inline-flex items-center gap-1.5 tabular-nums"
                              title={`${doc.maxSizeBytes.toLocaleString()} bytes`}
                            >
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

type CommType = "PERCENTAGE" | "FIXED";

type DecimalLike =
  number | string | { toNumber?: () => number; toString?: () => string };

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

function ServicePricingCard({
  role,
  serviceId,
  orderHref,
}: {
  serviceId: string;
  role: NonNullable<ServiceLandingPageProps["role"]>;
  orderHref?: string;
}) {
  const trpc = useTRPC();
  const { data, isLoading, isError, refetch } = useQuery(
    trpc.public.price.getCurrentPrice.queryOptions(serviceId),
  );
  const price = data as CurrentPricePayload | null | undefined;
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

  if (!price?.isActive)
    return (
      <section className="mx-auto max-w-xl px-6 text-center">
        <h2 className="text-3xl font-semibold">Service pricing</h2>
        <p className="mt-3 text-muted-foreground">
          There’s no published price for this service.
        </p>
        <a
          href={phone.href}
          className="mt-5 inline-flex items-center gap-2 font-semibold underline underline-offset-4"
        >
          <Phone size={16} aria-hidden />
          Ask about pricing
        </a>
      </section>
    );
  // Use the published final price directly. It already includes commission.
  const fee = Math.round(
    toNumber(role === "merchant" ? price.amount : price.finalPrice) * 100,
  );
  const rate = toNumber(price.gstRate);
  const tax = Math.round((fee * rate) / 100);
  const total = fee + tax;
  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6">
      <div className="grid overflow-hidden rounded-3xl border bg-card shadow-lg shadow-emerald-950/5 md:grid-cols-2">
        <div className="relative isolate overflow-hidden bg-[#073d34] p-7 text-white sm:p-10">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 400"
            fill="none"
            className="pointer-events-none absolute -top-20 -right-40 -z-10 w-96 text-emerald-200/15"
          >
            {Array.from({ length: 25 }, (_, i) => (
              <ellipse
                key={i}
                cx="200"
                cy="200"
                rx={80 + i * 4}
                ry={170 - i * 2}
                transform={`rotate(${i * 4} 200 200)`}
                stroke="currentColor"
              />
            ))}
          </svg>
          <h2 className="font-serif text-4xl tracking-tight">
            Service pricing
          </h2>
          <p className="mt-8 text-sm text-emerald-100">Total including GST</p>
          <p className="mt-2 text-[clamp(2rem,4vw,3rem)] font-semibold tracking-tight tabular-nums">
            ₹{formatMoney(total / 100)}
          </p>
          {orderHref && (
            <Link
              href={orderHref}
              className="mt-8 inline-flex w-full items-center justify-center gap-3 rounded-full bg-[#cdf6b5] px-4 py-4 font-semibold text-[#082e28] hover:bg-white"
            >
              Start application <ArrowRight size={18} aria-hidden />
            </Link>
          )}
        </div>
        <div className="self-center p-7 sm:p-10">
          <h3 className="flex items-center gap-3 text-xl font-semibold">
            <Receipt aria-hidden size={21} />
            Price breakdown
          </h3>
          <dl className="mt-6 space-y-4 tabular-nums">
            {role === "admin" && (
              <>
                <div className="flex justify-between gap-4">
                  <dt>Base price</dt>
                  <dd>₹{formatMoney(toNumber(price.amount))}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>
                    Commission
                    {price.commType === "PERCENTAGE"
                      ? ` (${toNumber(price.commValue)}%)`
                      : " (fixed)"}
                  </dt>
                  <dd>
                    ₹
                    {formatMoney(
                      price.commType === "FIXED"
                        ? toNumber(price.commValue)
                        : (fee - Math.round(toNumber(price.amount) * 100)) /
                            100,
                    )}
                  </dd>
                </div>
              </>
            )}
            <div className="flex justify-between gap-4">
              <dt>{role === "merchant" ? "Base price" : "Final price"}</dt>
              <dd>₹{formatMoney(fee / 100)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>GST ({rate}%)</dt>
              <dd>₹{formatMoney(tax / 100)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-dashed pt-4 font-semibold">
              <dt>Total</dt>
              <dd>₹{formatMoney(total / 100)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
export type ProcessStep = {
  title: string;
  description?: string;
  note?: string;
};
export type ComplianceProcessStepsProps = {
  eyebrow?: string;
  heading?: string;
  description?: string;
  steps?: ProcessStep[];
  appearance?: "emerald" | "plain";
  ctaLabel?: string;
  ctaHref?: string;
};
const defaultSteps: ProcessStep[] = [
  {
    title: "Review the requirements",
    description: "Check the fees and gather the documents you’ll need.",
    note: "You",
  },
  {
    title: "Share your details",
    description: "Complete the application and upload your documents.",
    note: "You",
  },
  {
    title: "We review your application",
    description:
      "Our team checks your details and contacts you if anything is missing.",
    note: "Our team",
  },
  {
    title: "We file and share updates",
    description:
      "Once everything is ready, we submit your application. Track its progress in your orders.",
    note: "Our team",
  },
];

export function ComplianceProcessSteps({
  eyebrow = "How it works",
  heading = "From application to filing",
  description = "See what you need to provide and what our team handles along the way.",
  steps = defaultSteps,
  appearance = "emerald",
  ctaLabel = "Explore services",
  ctaHref = "/services",
}: ComplianceProcessStepsProps) {
  const headingId = useId();
  const featured = appearance === "emerald";
  const items = steps.filter((step) => step?.title?.trim());
  const href = ctaHref.trim();
  if (!items.length) return null;
  return (
    <section
      aria-labelledby={headingId}
      className="@container mx-auto max-w-7xl px-4 py-16 text-foreground sm:px-6 lg:px-8 lg:py-18"
    >
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          {eyebrow && (
            <p className="mb-3 text-xs font-bold uppercase tracking-[.16em] text-emerald-700 dark:text-emerald-300">
              {eyebrow}
            </p>
          )}
          <h2
            id={headingId}
            className="font-serif text-4xl tracking-tight sm:text-5xl"
          >
            {heading}
          </h2>
          {description && (
            <p className="mt-3 max-w-2xl whitespace-pre-line leading-7 text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {ctaLabel.trim() &&
          /^(?:\/(?![\/\\])|#|https?:\/\/|mailto:|tel:)/i.test(href) && (
            <Link
              href={href}
              className={cn(
                "inline-flex items-center gap-3 rounded-full px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4",
                featured
                  ? "bg-[#073d34] text-white hover:bg-emerald-800 dark:bg-emerald-200 dark:text-emerald-950"
                  : "border hover:underline",
              )}
            >
              {ctaLabel}
              <ArrowUpRight aria-hidden className="size-4 shrink-0" />
            </Link>
          )}
      </header>
      <ol
        className={cn(
          "mt-10 grid gap-y-8 @[36rem]:grid-cols-2",
          items.length === 3
            ? "@[60rem]:grid-cols-3"
            : items.length > 3
              ? "@[60rem]:grid-cols-4"
              : "",
        )}
      >
        {items.map((step, index) => (
          <li key={index} className="min-w-0">
            <div className="flex items-center">
              <span
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums",
                  featured
                    ? "bg-[#073d34] text-[#cdf6b5] dark:bg-[#cdf6b5] dark:text-emerald-950"
                    : "border",
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              {index < items.length - 1 && (
                <span
                  aria-hidden
                  className="mx-4 hidden grow border-t border-dashed border-emerald-700/30 @[36rem]:block dark:border-emerald-300/40"
                />
              )}
            </div>
            <div className="mt-4 @[36rem]:pr-7">
              {step.note && (
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  {step.note}
                </p>
              )}
              <h3 className="text-lg font-semibold tracking-tight">
                {step.title}
              </h3>
              {step.description && (
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                  {step.description}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Footer() {
  return (
    <footer id="contact" className="bg-[#082e28] text-white">
      <div className="mx-auto grid max-w-7xl gap-9 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <Brand />
          <p className="mt-4 max-w-xs text-sm leading-6 text-emerald-50/75">
            Company registration, tax filing and accounting support across
            India.
          </p>
        </div>
        <nav
          aria-label="Services"
          className="grid content-start gap-3 text-sm text-emerald-50/80"
        >
          <h2 className="mb-1 font-semibold text-white">Services</h2>
          <Link className="hover:underline" href="/services">
            All services
          </Link>
          <Link className="hover:underline" href="/categories">
            Browse categories
          </Link>
        </nav>
        <nav
          aria-label="Accounts"
          className="grid content-start gap-3 text-sm text-emerald-50/80"
        >
          <h2 className="mb-1 font-semibold text-white">Zaicom Global</h2>
          <Link className="hover:underline" href="/#franchise">
            Become a partner
          </Link>
          <Link className="hover:underline" href="/auth/sign-in">
            Sign in
          </Link>
        </nav>
        <div className="grid content-start gap-3 text-sm text-emerald-50/80">
          <h2 className="mb-1 font-semibold text-white">Get help</h2>
          <a className="hover:underline" href={phone.href}>
            {phone.label}
          </a>
          <Link className="hover:underline" href="/#faq">
            Common questions
          </Link>
        </div>
      </div>
      <p className="mx-auto max-w-7xl border-t border-white/15 px-4 py-5 text-xs text-emerald-50/75 sm:px-6 lg:px-8">
        © Zaicom Global. All rights reserved.
      </p>
    </footer>
  );
}
