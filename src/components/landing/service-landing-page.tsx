"use client";

import { useId, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import { Brand, phone } from "@/components/landing/brand";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileCheck2,
  Phone,
  Receipt,
  FileText,
  Info,
  AlertCircle,
  FolderOpen,
  Files,
  FileImage,
  ClipboardCheck,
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
  imageSrc = "/images/hero-consultant.png",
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
        imageSrc={imageSrc}
        orderHref={orderHref}
      />
      <ComplianceCheckList key={service.id} serviceId={service.id} />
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
  orderHref,
}: {
  service: ServiceBySlugPayload;
  imageSrc: string;
  orderHref: string;
}) {
  const withImage = Boolean(imageSrc.trim());
  return (
    <section className="overflow-hidden bg-[#f4f9f6] text-[#102f29] dark:bg-[#0b241f] dark:text-white">
      <div
        className={cn(
          "mx-auto grid max-w-7xl items-center gap-8 px-4 pt-12 sm:px-6 md:pt-0 lg:px-8",
          withImage ? "md:grid-cols-2" : "pb-12 md:pb-0",
        )}
      >
        <div className="relative z-10 min-w-0 md:py-16 lg:py-20">
          <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-800 dark:text-emerald-300">
            <span className="h-0.5 w-8 bg-current" />
            Zaicom Global
          </p>
          <h1 className="mt-5 text-balance text-[clamp(2.4rem,4.6vw,4.2rem)] font-semibold leading-[1.06] tracking-[-0.055em]">
            {service.name}
          </h1>
          {service.description && (
            <p className="mt-5 max-w-xl whitespace-pre-line text-lg leading-8 opacity-80">
              {service.description}
            </p>
          )}
          {!service.isActive && (
            <p className="mt-5 font-semibold">
              Applications are currently closed.
            </p>
          )}
          <div className="mt-8 flex flex-wrap gap-3 text-sm font-semibold">
            {service.isActive && (
              <Link
                href={orderHref}
                className="inline-flex min-h-12 items-center gap-3 rounded-lg bg-[#007a55] px-5 text-white hover:bg-emerald-900"
              >
                Start application <ArrowRight size={17} aria-hidden />
              </Link>
            )}
            <a
              href="#documents"
              className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-emerald-900/20 bg-white px-5 text-emerald-950 hover:border-emerald-700"
            >
              View documents
            </a>
          </div>
        </div>
        {withImage && (
          <div className="relative isolate mx-auto aspect-[1.32] w-full max-w-[540px] self-end md:aspect-[1.04]">
            <div
              aria-hidden
              className="absolute inset-x-[4%] bottom-0 aspect-square translate-y-[26%] md:translate-y-[13%] rounded-full bg-[#c4ebd9] ring-1 ring-emerald-700/20 outline outline-offset-[14px] outline-emerald-700/15 dark:bg-emerald-900"
            />
            <Image
              src={imageSrc.trim()}
              alt=""
              width={2496}
              height={1664}
              sizes="(min-width: 1200px) 780px, (min-width: 768px) 66vw, 112vw"
              preload
              className="absolute bottom-0 left-1/2 w-[115%] max-w-none -translate-x-1/2 md:w-[142%]"
            />
            <div className="absolute bottom-[13%] left-0 flex items-center gap-3 max-sm:scale-[0.8] origin-left rounded-xl bg-white p-3 text-sm text-emerald-950 shadow-[0_12px_36px_#092e2326] lg:p-4">
              <FileCheck2
                aria-hidden
                className="size-10 rounded-lg bg-emerald-100 p-2 text-emerald-800"
              />
              <div>
                <p className="font-bold">Filing support</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-emerald-800">
                  <Check size={14} aria-hidden />
                  Document review
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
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
      className="@container scroll-mt-20 mx-auto max-w-7xl px-4 py-16 text-foreground [overflow-wrap:anywhere] sm:px-6 lg:px-8 lg:py-24"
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
            <h2
              id={headingId}
              className="text-3xl leading-[1.1] font-semibold tracking-tight text-balance @[34rem]:text-4xl @[56rem]:text-5xl"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-4 max-w-xl text-sm leading-6 text-emerald-50/80 @[34rem]:text-base">
                {subtitle}
              </p>
            )}
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 240 160"
            fill="none"
            className="hidden w-1/4 max-w-60 shrink-0 overflow-visible @[42rem]:block"
          >
            {[96, 120, 144, 168, 192, 216].map((r) => (
              <circle
                key={r}
                cx="135"
                cy="90"
                r={r}
                stroke="#a4efc8"
                opacity=".12"
              />
            ))}
            <g transform="rotate(-7 120 80)">
              <path
                d="M40 126V40Q40 30 50 30H91L107 46H186Q196 46 196 56V126Z"
                fill="#43aa83"
              />
              <rect
                x="67"
                y="28"
                width="106"
                height="99"
                rx="7"
                fill="#b8ead4"
                transform="rotate(-7 67 28)"
              />
              <rect
                x="84"
                y="10"
                width="95"
                height="113"
                rx="7"
                fill="#f6fff9"
                transform="rotate(9 84 10)"
              />
              <path
                d="M99 34L150 42M97 46L139 53"
                stroke="#73b5a0"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M40 126L30 70Q28 60 40 60H194Q206 60 208 72L217 126Q219 139 207 139H55Q42 139 40 126"
                fill="#bbf4ce"
              />
              <path
                d="M52 82H89"
                stroke="#36856a"
                strokeWidth="6"
                strokeLinecap="round"
              />
            </g>
            <circle
              cx="194"
              cy="119"
              r="28"
              fill="#0b624e"
              stroke="#e1ffeb"
              strokeWidth="4"
            />
            <path
              d="M182 119L190 127L206 110"
              stroke="white"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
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
                className={`grid w-full gap-5 ${GRID_CLASS[columns]}`}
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
                      className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-[0_4px_16px_-10px_rgba(8,46,40,0.18)] @[36rem]:p-6"
                    >
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <span className="grid size-11 place-items-center rounded-xl bg-[#eef8f2] text-emerald-800 dark:bg-emerald-300/10 dark:text-emerald-200">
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
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs font-medium text-muted-foreground">
                          {!!formats.length && (
                            <div className="flex flex-wrap gap-1.5">
                              <span className="sr-only">Accepted formats</span>
                              {formats.map((label) => (
                                <span
                                  key={label}
                                  className="rounded-md border border-border px-2 py-1 text-[11px] font-semibold tracking-wide"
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
        <div className="relative isolate overflow-hidden bg-[#083e35] p-7 text-white sm:p-10">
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
          <h2 className="text-3xl font-semibold tracking-tight">
            Service pricing
          </h2>
          <p className="mt-8 text-sm text-emerald-100">Total including GST</p>
          <p className="mt-2 text-4xl font-semibold tracking-tight tabular-nums">
            ₹{formatMoney(total / 100)}
          </p>
          {orderHref && (
            <Link
              href={orderHref}
              className="mt-8 inline-flex w-full items-center justify-center gap-3 rounded-xl bg-[#baf6cc] px-4 py-4 font-semibold text-[#082e28] hover:bg-white"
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
                    ₹{formatMoney(
                      price.commType === "FIXED"
                        ? toNumber(price.commValue)
                        : (fee - Math.round(toNumber(price.amount) * 100)) / 100,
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

function RouteIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 420 150"
      fill="none"
      className="pointer-events-none mt-8 hidden w-full @[52rem]:block"
    >
      {Array.from({ length: 17 }, (_, i) => (
        <path
          key={i}
          d={`M-10 ${62 + 5 * i} C115 ${-68 + 10 * i} 200 ${238 - 6 * i} 435 ${54 + 5 * i}`}
          stroke="#78dcb7"
          strokeOpacity=".16"
        />
      ))}
      <path
        d="M54 100 C110 100 116 38 180 54 S263 142 361 31"
        stroke="#c2f7ce"
        strokeWidth="2"
        strokeDasharray="4 7"
        strokeLinecap="round"
      />
      {[
        [54, 100],
        [180, 54],
        [275, 85],
        [361, 31],
      ].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="13" fill="#0b4339" stroke="#95ddb4" />
          <circle cx={x} cy={y} r="5" fill="#c2f7ce" />
        </g>
      ))}
    </svg>
  );
}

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
      className="@container mx-auto max-w-7xl px-4 py-16 text-foreground sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="grid items-start gap-10 [overflow-wrap:anywhere] @[52rem]:grid-cols-[2fr_3fr] @[52rem]:gap-14 @[68rem]:gap-20">
        <header
          className={
            featured
              ? "overflow-hidden rounded-3xl bg-[#082e28] text-white"
              : ""
          }
        >
          <div className={featured ? "p-6 @[28rem]:p-9 @[52rem]:pb-0" : ""}>
            {eyebrow && (
              <p
                className={cn(
                  "mb-4 text-xs font-bold tracking-[0.16em] uppercase",
                  featured
                    ? "text-[#c2f7ce]"
                    : "text-emerald-800 dark:text-emerald-300",
                )}
              >
                {eyebrow}
              </p>
            )}
            <h2
              id={headingId}
              className="max-w-sm text-4xl leading-[1.09] font-semibold tracking-tight text-balance @[64rem]:text-5xl"
            >
              {heading}
            </h2>
            {description && (
              <p
                className={cn(
                  "mt-5 max-w-md text-base leading-7 whitespace-pre-line",
                  featured ? "text-emerald-50/80" : "text-muted-foreground",
                )}
              >
                {description}
              </p>
            )}
            {ctaLabel.trim() &&
              /^(?:\/(?![\/\\])|#|https?:\/\/|mailto:|tel:)/i.test(href) && (
                <Link
                  href={href}
                  className={cn(
                    "mt-7 inline-flex items-center gap-3 rounded-full px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4",
                    featured
                      ? "bg-[#c2f7ce] text-[#082e28] hover:bg-white"
                      : "bg-[#082e28] text-white hover:bg-emerald-800 dark:bg-emerald-200 dark:text-emerald-950",
                  )}
                >
                  {ctaLabel}
                  <ArrowUpRight aria-hidden className="size-4 shrink-0" />
                </Link>
              )}
          </div>
          {featured && <RouteIllustration />}
        </header>
        <ol role="list" className="min-w-0 @[52rem]:py-2">
          {items.map((step, index) => (
            <li
              key={index}
              className="relative grid grid-cols-[auto_1fr] gap-4 pb-9 last:pb-0 @[32rem]:gap-6"
            >
              {index < items.length - 1 && (
                <span
                  aria-hidden
                  className="absolute top-13 bottom-1 left-6 border-l border-dashed border-emerald-800/35 dark:border-emerald-200/40"
                />
              )}
              <span
                aria-hidden
                className="grid size-12 place-items-center rounded-full border border-emerald-800/15 bg-[#ecf8f1] text-sm font-bold text-emerald-900 tabular-nums dark:border-emerald-300/20 dark:bg-emerald-300/10 dark:text-emerald-200"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg leading-7 font-semibold tracking-tight @[32rem]:text-xl">
                    {step.title}
                  </h3>
                  {step.note?.trim() && (
                    <span className="max-w-full rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
                      {step.note}
                    </span>
                  )}
                </div>
                {step.description && (
                  <p className="mt-2 max-w-xl text-[15px] leading-6 whitespace-pre-line text-muted-foreground">
                    {step.description}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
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
