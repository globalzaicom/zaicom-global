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
} from "lucide-react";

import { useTRPC } from "@/trpc/client";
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
    isRequired: boolean;
};

export interface ComplianceCheckListProps {
    serviceId: string;
    title?: string;
    subtitle?: string;
    filterMode?: "all" | "required" | "optional";
    columns?: 1 | 2 | 3;
    showMimeType?: boolean;
    showSummaryCounts?: boolean;
    footerNote?: string;
}

const GRID_CLASS: Record<1 | 2 | 3, string> = {
    1: "grid-cols-1",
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

export function ComplianceCheckList({
                                        serviceId,
                                        title = "Required Compliance Documents",
                                        subtitle = "Keep these documents ready before starting your registration or compliance order.",
                                        filterMode = "all",
                                        columns = 2,
                                        showMimeType = true,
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
            className="w-full px-4 py-10 sm:px-6 lg:px-10 xl:px-12"
        >
            {/* Header Row */}
            <div className="mb-6 flex w-full flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="space-y-1">
                    <h2 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                        {title}
                    </h2>
                    {subtitle && (
                        <p className="text-muted-foreground max-w-3xl text-sm sm:text-base">
                            {subtitle}
                        </p>
                    )}
                </div>

                {showSummaryCounts && allDocs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                            Total: {allDocs.length}
                        </Badge>
                        <Badge variant="default" className="text-xs">
                            Required: {requiredCount}
                        </Badge>
                        {optionalCount > 0 && (
                            <Badge variant="outline" className="text-xs">
                                Optional: {optionalCount}
                            </Badge>
                        )}
                    </div>
                )}
            </div>

            {/* Interactive Filter Tabs when Puck filterMode is set to "all" */}
            {filterMode === "all" && allDocs.length > 0 && (
                <div className="mb-6 flex w-full flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        size="sm"
                        variant={selectedFilter === "all" ? "default" : "outline"}
                        onClick={() => setSelectedFilter("all")}
                    >
                        All ({allDocs.length})
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant={selectedFilter === "required" ? "default" : "outline"}
                        onClick={() => setSelectedFilter("required")}
                    >
                        Required ({requiredCount})
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant={selectedFilter === "optional" ? "default" : "outline"}
                        onClick={() => setSelectedFilter("optional")}
                    >
                        Optional ({optionalCount})
                    </Button>
                </div>
            )}

            {/* States */}
            {!cleanServiceId ? (
                <Card className="w-full border-dashed">
                    <CardHeader className="text-center">
                        <CardTitle className="text-base">Compliance Checklist</CardTitle>
                        <CardDescription>
                            Enter a <strong>Service ID</strong> in the Puck inspector to load
                            required documents.
                        </CardDescription>
                    </CardHeader>
                </Card>
            ) : isLoading ? (
                <div className={`grid w-full gap-4 ${GRID_CLASS[columns]}`}>
                    {Array.from({ length: 4 }).map((_, idx) => (
                        <Card key={idx} className="w-full animate-pulse">
                            <CardHeader className="space-y-3 pb-3">
                                <div className="flex items-center justify-between">
                                    <div className="bg-muted h-9 w-9 rounded-lg" />
                                    <div className="bg-muted h-5 w-20 rounded-full" />
                                </div>
                                <div className="bg-muted h-5 w-2/3 rounded" />
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="bg-muted/70 h-4 w-full rounded" />
                                <div className="bg-muted/50 h-4 w-4/5 rounded" />
                                <div className="bg-muted/40 h-6 w-1/2 rounded" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : isError ? (
                <Card className="border-destructive/30 bg-destructive/5 w-full">
                    <CardHeader className="items-center text-center">
                        <div className="bg-destructive/10 text-destructive flex h-10 w-10 items-center justify-center rounded-full">
                            <AlertCircle className="h-5 w-5" />
                        </div>
                        <CardTitle className="text-destructive text-base">
                            Failed to load document checklist
                        </CardTitle>
                        <CardDescription>
                            Something went wrong while fetching required documents for this
                            service.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex justify-center">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void refetch()}
                        >
                            Try again
                        </Button>
                    </CardContent>
                </Card>
            ) : visibleDocs.length === 0 ? (
                <Card className="w-full border-dashed">
                    <CardHeader className="items-center text-center">
                        <div className="bg-muted text-muted-foreground flex h-11 w-11 items-center justify-center rounded-full">
                            <FolderOpen className="h-5 w-5" />
                        </div>
                        <CardTitle className="text-base">No documents found</CardTitle>
                        <CardDescription>
                            No compliance documents match the selected filter for this service.
                        </CardDescription>
                    </CardHeader>
                </Card>
            ) : (
                <>
                    <div className={`grid w-full gap-4 ${GRID_CLASS[columns]}`}>
                        {visibleDocs.map((doc) => {
                            const formatLabels = formatMimeTypes(doc.mimeType);

                            return (
                                <Card
                                    key={doc.id}
                                    className="border-border/70 bg-card hover:border-primary/35 flex w-full flex-col justify-between transition-colors"
                                >
                                    <CardHeader className="space-y-3 pb-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="bg-primary/10 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                                                <FileText className="h-4 w-4" />
                                            </div>

                                            <Badge
                                                variant={doc.isRequired ? "default" : "secondary"}
                                                className="text-xs"
                                            >
                                                {doc.isRequired ? "Required" : "Optional"}
                                            </Badge>
                                        </div>

                                        <CardTitle className="text-base font-semibold leading-snug">
                                            {doc.name}
                                        </CardTitle>
                                    </CardHeader>

                                    <CardContent className="space-y-4">
                                        <CardDescription className="text-sm leading-relaxed">
                                            {doc.description ||
                                                "Provide a clear, legible copy of this document for verification."}
                                        </CardDescription>

                                        {showMimeType && formatLabels.length > 0 && (
                                            <div className="border-border/60 flex flex-wrap items-center gap-1.5 border-t pt-3">
                        <span className="text-muted-foreground mr-1 inline-flex items-center gap-1 text-xs">
                          <FileCode2 className="h-3.5 w-3.5" />
                          <span>Accepted formats:</span>
                        </span>
                                                {formatLabels.map((label, idx) => (
                                                    <Badge
                                                        key={idx}
                                                        variant="outline"
                                                        className="px-2 py-0.5 text-[11px] font-medium"
                                                    >
                                                        {label}
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>

                    {footerNote && (
                        <div className="border-border/60 bg-muted/35 text-muted-foreground mt-6 flex w-full items-center gap-2.5 rounded-xl border px-4 py-3 text-xs sm:text-sm">
                            <CheckCircle2 className="text-primary h-4 w-4 shrink-0" />
                            <span>{footerNote}</span>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}

export const ComplianceCheckListBlock: ComponentConfig<ComplianceCheckListProps> =
    {
        label: "Compliance Checklist",
        fields: {
            serviceId: {
                type: "text",
                label: "Service ID",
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
            title: "Required Compliance Documents",
            subtitle:
                "Keep these documents ready before starting your registration or compliance order.",
            filterMode: "all",
            columns: 2,
            showMimeType: true,
            showSummaryCounts: true,
            footerNote:
                "All uploaded documents are linked to your order and reviewed during verification.",
        },
        render: (props) => <ComplianceCheckList {...props} />,
    };