"use client";

import * as React from "react";
import { useTRPC } from "@/trpc/client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CreateRequiredDocumentForm } from "@/components/document/create-required-document-form";
import { toast } from "@/components/ui/toast";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
    AlertCircle,
    CheckCircle2,
    FileBadge2,
    FileImage,
    FileSpreadsheet,
    FileText,
    FolderOpen,
    HardDrive,
    Loader2,
    Trash2,
} from "lucide-react";

interface RequiredDocumentsProps {
    serviceId: string;
    canCreate?: boolean;
    canDelete?: boolean;
}

const MIME_TYPE_META: Record<
    string,
    { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
    "application/pdf": {
        label: "PDF (.pdf)",
        icon: FileText,
    },
    "image/jpeg": {
        label: "JPEG (.jpeg)",
        icon: FileImage,
    },
    "image/jpg": {
        label: "JPG (.jpg)",
        icon: FileImage,
    },
    "image/png": {
        label: "PNG (.png)",
        icon: FileImage,
    },
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
        label: "Word (.docx)",
        icon: FileSpreadsheet,
    },
};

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

export function RequiredDocuments({
    serviceId,
    canCreate = false,
    canDelete = false,
}: RequiredDocumentsProps) {
    const trpc = useTRPC();
    const [deletingId, setDeletingId] = React.useState<string | null>(null);

    const {
        data,
        isPending,
        isError,
        error,
        refetch,
    } = useQuery(
        trpc.public.document.getRequiredDocuments.queryOptions(serviceId)
    );

    const deleteDocumentMutation = useMutation(
        trpc.admin.document.deleteDocumentRequirement.mutationOptions({
            onMutate: (id: string) => {
                setDeletingId(id);
            },
            onSuccess: async () => {
                toast.add({
                    type: "success",
                    description: "Document requirement deleted",
                });
                await refetch();
            },
            onError: (err) => {
                toast.add({
                    type: "error",
                    description: err.message || "Failed to delete document requirement",
                });
            },
            onSettled: () => {
                setDeletingId(null);
            },
        })
    );

    const handleDelete = async (id: string) => {
        await deleteDocumentMutation.mutateAsync(id);
    };

    if (isPending) {
        return (
            <Card className="border-border/60 overflow-hidden shadow-xs">
                <CardHeader className="bg-muted/20 flex flex-col gap-4 pb-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3.5">
                        <Skeleton className="size-10 shrink-0 rounded-xl" />
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-44" />
                            <Skeleton className="h-4 w-72 max-w-full" />
                        </div>
                    </div>
                    {canCreate && <Skeleton className="h-9 w-44 rounded-md" />}
                </CardHeader>
                <Separator />
                <CardContent className="space-y-3 pt-6">
                    <Skeleton className="h-20 w-full rounded-xl" />
                    <Skeleton className="h-20 w-full rounded-xl" />
                </CardContent>
            </Card>
        );
    }

    if (isError) {
        return (
            <Card className="border-destructive/30 bg-destructive/5 shadow-xs">
                <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center">
                    <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full">
                        <AlertCircle className="size-6" />
                    </div>
                    <div className="space-y-1">
                        <p className="text-base font-semibold">
                            Failed to load required documents
                        </p>
                        <p className="text-muted-foreground max-w-md text-xs sm:text-sm">
                            {error?.message || "An unexpected error occurred."}
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void refetch()}
                        className="mt-1"
                    >
                        Try Again
                    </Button>
                </CardContent>
            </Card>
        );
    }

    const documents = data ?? [];
    const mandatoryCount = documents.filter((doc) => doc.isRequired).length;

    return (
        <Card className="border-border/60 overflow-hidden shadow-xs">
            <CardHeader className="bg-muted/20 flex flex-col gap-4 pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                    <div className="border-primary/20 bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
                        <FileBadge2 className="size-5" />
                    </div>

                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="text-lg font-semibold tracking-tight">
                                Required Documents
                            </CardTitle>
                            {documents.length > 0 && (
                                <Badge
                                    variant="secondary"
                                    className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                                >
                                    {documents.length}{" "}
                                    {documents.length === 1 ? "document" : "documents"}
                                    {mandatoryCount > 0 ? ` · ${mandatoryCount} mandatory` : ""}
                                </Badge>
                            )}
                        </div>
                        <CardDescription className="text-sm">
                            Documents applicants must upload when requesting this service.
                        </CardDescription>
                    </div>
                </div>

                {canCreate && (
                    <div className="shrink-0">
                        <CreateRequiredDocumentForm
                            serviceId={serviceId}
                            success={() => {
                                void refetch();
                            }}
                        />
                    </div>
                )}
            </CardHeader>

            <Separator />

            <CardContent className="pt-6">
                {documents.length === 0 ? (
                    <div className="border-border/70 bg-muted/15 flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center">
                        <div className="bg-muted text-muted-foreground mb-3 flex size-12 items-center justify-center rounded-full">
                            <FolderOpen className="size-6" />
                        </div>
                        <p className="text-foreground text-sm font-semibold">
                            No document requirements yet
                        </p>
                        <p className="text-muted-foreground mt-1 max-w-sm text-xs leading-relaxed">
                            {canCreate
                                ? 'Click "Add Document Requirement" above to define required or optional files for this service.'
                                : "No documents are currently listed for this service."}
                        </p>
                    </div>
                ) : (
                    <ul className="space-y-3">
                        {documents.map((doc) => {
                            const isDeletingThis =
                                deleteDocumentMutation.isPending && deletingId === doc.id;
                            const mimeMeta = MIME_TYPE_META[doc.mimeType] ?? {
                                label: doc.mimeType,
                                icon: FileText,
                            };
                            const MimeIcon = mimeMeta.icon;
                            const formattedSize = formatFileSize(doc.maxSizeBytes);

                            return (
                                <li
                                    key={doc.id}
                                    className="group border-border/60 bg-card hover:border-primary/30 hover:bg-muted/25 flex items-start justify-between gap-4 rounded-xl border p-4 transition-all duration-150"
                                >
                                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                                        <div className="bg-muted/70 text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors">
                                            <MimeIcon className="size-4" />
                                        </div>

                                        <div className="min-w-0 flex-1 space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-foreground text-sm font-semibold leading-none">
                                                    {doc.name}
                                                </span>

                                                <Badge
                                                    variant={doc.isRequired ? "default" : "secondary"}
                                                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                                                >
                                                    {doc.isRequired && (
                                                        <CheckCircle2 className="size-3" />
                                                    )}
                                                    <span>
                                                        {doc.isRequired ? "Mandatory" : "Optional"}
                                                    </span>
                                                </Badge>

                                                <Badge
                                                    variant="outline"
                                                    className="bg-background font-mono text-[11px] font-normal"
                                                >
                                                    {mimeMeta.label}
                                                </Badge>

                                                {formattedSize && (
                                                    <Badge
                                                        variant="outline"
                                                        className="bg-background inline-flex items-center gap-1 text-[11px] font-normal tabular-nums"
                                                        title={`${doc.maxSizeBytes.toLocaleString()} bytes`}
                                                    >
                                                        <HardDrive className="text-muted-foreground size-3" />
                                                        <span>Max {formattedSize}</span>
                                                    </Badge>
                                                )}
                                            </div>

                                            {doc.description && (
                                                <p className="text-muted-foreground text-xs leading-relaxed">
                                                    {doc.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {canDelete && (
                                        <AlertDialog>
                                            <AlertDialogTrigger
                                                render={
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive size-8 shrink-0 rounded-lg transition-colors"
                                                        disabled={isDeletingThis}
                                                        aria-label={`Delete ${doc.name}`}
                                                    />
                                                }
                                            >
                                                {isDeletingThis ? (
                                                    <Loader2 className="size-4 animate-spin" />
                                                ) : (
                                                    <Trash2 className="size-4" />
                                                )}
                                            </AlertDialogTrigger>

                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>
                                                        Delete document requirement?
                                                    </AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This will remove &ldquo;{doc.name}&rdquo; from this
                                                        service. Existing applicant submissions will not be
                                                        affected.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>

                                                <AlertDialogFooter>
                                                    <AlertDialogCancel disabled={isDeletingThis}>
                                                        Cancel
                                                    </AlertDialogCancel>
                                                    <AlertDialogAction
                                                        onClick={() => void handleDelete(doc.id)}
                                                        disabled={isDeletingThis}
                                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                    >
                                                        {isDeletingThis && (
                                                            <Loader2 className="mr-2 size-4 animate-spin" />
                                                        )}
                                                        Delete
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}