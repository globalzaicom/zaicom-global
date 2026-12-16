"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { RequiredDocuments } from "@/components/document/required-documents";
import { ListPrice } from "@/components/price/list-price";
import { EditServiceFormDialog } from "@/components/service/edit-service-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    AlertCircle,
    ArrowLeft,
    Briefcase,
    CheckCircle2,
    Layers,
    Link2,
    Loader2,
    PauseCircle,
    Pencil,
    Power,
    PowerOff,
    Trash2,
} from "lucide-react";

interface ServiceProps {
    slug: string;
    canUpdate?: boolean;
    canManageDocuments?: boolean;
    canDeleteDocuments?: boolean;
    backHref?: string;
    canDelete?: boolean;
}

export function Service({
                            slug,
                            canUpdate = false,
                            canManageDocuments = false,
                            canDeleteDocuments = false,
                            backHref = "/services",
                            canDelete = false,
                        }: ServiceProps) {
    const router = useRouter();
    const trpc = useTRPC();
    const queryClient = useQueryClient();
    const [isEditOpen, setIsEditOpen] = useState(false);

    const {
        data,
        isPending,
        isError,
        error,
        refetch,
    } = useQuery(trpc.public.service.getServiceBySlug.queryOptions(slug));

    const invalidateServicesList = async () => {
        await queryClient.invalidateQueries({
            queryKey: trpc.public.service.filterServices.infiniteQueryKey(),
        });
    };

    const deleteServiceMutation = useMutation(
        trpc.admin.service.deleteService.mutationOptions({
            onSuccess: async () => {
                await invalidateServicesList();
                router.push(backHref);
            },
        })
    );

    const activateServiceMutation = useMutation(
        trpc.admin.service.activeService.mutationOptions({
            onSuccess: async () => {
                await invalidateServicesList();
                await refetch();
            },
        })
    );

    const deActivateServiceMutation = useMutation(
        trpc.admin.service.deActivateService.mutationOptions({
            onSuccess: async () => {
                await invalidateServicesList();
                await refetch();
            },
        })
    );

    const puckRoute = `/puck/services/${slug}`;
    const isStatusMutating =
        activateServiceMutation.isPending || deActivateServiceMutation.isPending;
    const isBusy = isStatusMutating || deleteServiceMutation.isPending;

    const handleToggleActive = async () => {
        if (!data) return;

        if (data.isActive) {
            await toast.promise(deActivateServiceMutation.mutateAsync(data.id), {
                loading: "Deactivating service...",
                success: "Service deactivated.",
                error: (err) => `Failed to deactivate service: ${err.message}`,
            });
        } else {
            await toast.promise(activateServiceMutation.mutateAsync(data.id), {
                loading: "Activating service...",
                success: "Service activated.",
                error: (err) => `Failed to activate service: ${err.message}`,
            });
        }
    };

    const handleDelete = async () => {
        if (!data) return;

        await toast.promise(deleteServiceMutation.mutateAsync(data.id), {
            loading: "Deleting service...",
            success: "Service deleted.",
            error: (err) => `Failed to delete service: ${err.message}`,
        });
    };

    if (isPending) {
        return (
            <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <Skeleton className="h-5 w-32 rounded-md" />
                <Card className="border-border/60 overflow-hidden shadow-xs">
                    <CardHeader className="bg-muted/20 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3.5">
                            <Skeleton className="size-11 shrink-0 rounded-xl" />
                            <div className="space-y-2">
                                <div className="flex items-center gap-2.5">
                                    <Skeleton className="h-7 w-56" />
                                    <Skeleton className="h-5 w-16 rounded-full" />
                                </div>
                                <Skeleton className="h-4 w-80 max-w-full" />
                                <Skeleton className="h-5 w-44 rounded-md" />
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Skeleton className="h-9 w-24 rounded-md" />
                            <Skeleton className="h-9 w-28 rounded-md" />
                        </div>
                    </CardHeader>
                </Card>
                <Skeleton className="h-64 w-full rounded-xl" />
                <Skeleton className="h-64 w-full rounded-xl" />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                <Card className="border-destructive/30 bg-destructive/5 shadow-xs">
                    <CardContent className="flex flex-col items-center justify-center gap-4 py-14 text-center">
                        <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full">
                            <AlertCircle className="size-6" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-base font-semibold">
                                Failed to load service details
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
            </div>
        );
    }

    if (!data) {
        return (
            <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                <Card className="border-border/60 bg-muted/15 shadow-xs">
                    <CardContent className="flex flex-col items-center justify-center gap-4 py-14 text-center">
                        <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
                            <AlertCircle className="size-6" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-base font-semibold">Service not found</p>
                            <p className="text-muted-foreground text-xs sm:text-sm">
                                No service matches the slug &ldquo;{slug}&rdquo;.
                            </p>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={<Link href={backHref} />}
                            className="mt-1"
                        >
                            <ArrowLeft className="mr-1.5 size-4" />
                            Back to Services
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
            {/* Top Back Navigation */}
            <div>
                <Button
                    variant="ghost"
                    size="sm"
                    nativeButton={false}
                    render={
                        <Link
                            href={backHref}
                            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 px-2"
                        >
                            <ArrowLeft className="size-4 shrink-0" />
                            <span>Back to Services</span>
                        </Link>
                    }
                />
            </div>

            {/* Service Overview Hero Card */}
            <Card className="border-border/60 overflow-hidden shadow-xs">
                <CardHeader className="bg-muted/20 flex flex-col gap-5 pb-6 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-3.5">
                        <div className="border-primary/20 bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl border">
                            <Briefcase className="size-5" />
                        </div>

                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <CardTitle className="text-xl font-bold tracking-tight sm:text-2xl">
                                    {data.name}
                                </CardTitle>
                                <Badge
                                    variant={data.isActive ? "default" : "secondary"}
                                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                                >
                                    {data.isActive ? (
                                        <CheckCircle2 className="size-3" />
                                    ) : (
                                        <PauseCircle className="size-3" />
                                    )}
                                    <span>{data.isActive ? "Active" : "Inactive"}</span>
                                </Badge>
                            </div>

                            <CardDescription className="max-w-2xl text-sm leading-relaxed">
                                {data.description ||
                                    "No description provided for this service."}
                            </CardDescription>
                        </div>
                    </div>

                    {/* Action Toolbar */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {canUpdate && (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() => void handleToggleActive()}
                                    className="inline-flex items-center gap-1.5"
                                >
                                    {isStatusMutating ? (
                                        <Loader2 className="size-3.5 shrink-0 animate-spin" />
                                    ) : data.isActive ? (
                                        <PowerOff className="size-3.5 shrink-0" />
                                    ) : (
                                        <Power className="size-3.5 shrink-0" />
                                    )}
                                    <span>{data.isActive ? "Deactivate" : "Activate"}</span>
                                </Button>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() => setIsEditOpen(true)}
                                    className="inline-flex items-center gap-1.5"
                                >
                                    <Pencil className="size-3.5 shrink-0" />
                                    <span>Edit</span>
                                </Button>
                            </>
                        )}

                        <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={
                                <Link
                                    href={puckRoute}
                                    className="inline-flex items-center gap-1.5"
                                >
                                    <Layers className="size-3.5 shrink-0" />
                                    <span>Manage Page</span>
                                </Link>
                            }
                        />

                        {canDelete && (
                            <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => void handleDelete()}
                                className="inline-flex items-center gap-1.5"
                            >
                                {deleteServiceMutation.isPending ? (
                                    <Loader2 className="size-3.5 shrink-0 animate-spin" />
                                ) : (
                                    <Trash2 className="size-3.5 shrink-0" />
                                )}
                                <span>Delete</span>
                            </Button>
                        )}
                    </div>
                </CardHeader>

                <Separator />

                <CardContent className="bg-background/60 flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                    <div className="text-muted-foreground inline-flex items-center gap-1.5">
                        <Link2 className="size-3.5 shrink-0" />
                        <span>Route slug:</span>
                        <code className="bg-muted text-foreground rounded px-2 py-0.5 font-mono text-[11px]">
                            /services/{data.slug}
                        </code>
                    </div>
                    <span className="text-muted-foreground font-mono text-[11px]">
            ID: {data.id}
          </span>
                </CardContent>
            </Card>

            {/* Documents & Pricing Sections */}
            <div className="space-y-6">
                <RequiredDocuments
                    serviceId={data.id}
                    canCreate={canManageDocuments}
                    canDelete={canDeleteDocuments}
                />

                <ListPrice serviceId={data.id} />
            </div>

            {canUpdate && (
                <EditServiceFormDialog
                    id={data.id}
                    name={data.name}
                    slug={data.slug}
                    description={data.description}
                    categoryId={data.categoryId ?? null}
                    open={isEditOpen}
                    onOpenChange={setIsEditOpen}
                    onSuccess={async () => {
                        await refetch();
                    }}
                />
            )}
        </div>
    );
}