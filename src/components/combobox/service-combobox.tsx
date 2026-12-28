"use client";

import * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { useTRPC } from "@/trpc/client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useDebounceCallback } from "usehooks-ts";
import { useInView } from "react-intersection-observer";
import { ChevronsUpDown, Search, Wrench, X } from "lucide-react";

import type { ServiceType } from "@/generated/prisma/enums";
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxList,
} from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ServiceItem } from "@/components/combobox/item/service-item";
import { cn } from "@/lib/utils";

export interface ServiceSummary {
    id: string;
    name: string;
    slug: string;
    type: ServiceType;
    description?: string | null;
}

interface ServiceComboboxProps {
    value: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    /** Optional service type filter/param passed into the query and item context */
    type?: ServiceType;
    /** Pre-resolved service metadata (e.g. from route slug beyond pagination limit) */
    initialService?: ServiceSummary | null;
    /** Fallback label shown while service metadata is resolving */
    fallbackLabel?: string;
}

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function ServiceCombobox({
                                    value,
                                    onChange,
                                    onBlur,
                                    placeholder = "Select a service...",
                                    className,
                                    disabled = false,
                                    type,
                                    initialService = null,
                                    fallbackLabel,
                                }: ServiceComboboxProps) {
    const trpc = useTRPC();
    const [open, setOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const [selectedServiceCache, setSelectedServiceCache] =
        useState<ServiceSummary | null>(initialService);

    const debounceSearch = useDebounceCallback(setDebouncedSearchTerm, 300);
    const { ref, inView } = useInView();

    const infinite = trpc.public.service.filterServices.infiniteQueryOptions(
        {
            limit: 10,
            direction: "forward",
            type,
            search:
                debouncedSearchTerm.trim() === "" ? undefined : debouncedSearchTerm,
        },
        {
            getNextPageParam: (lastPage) => lastPage.nextCursor,
            initialCursor: undefined,
        }
    );

    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
    } = useInfiniteQuery(infinite);

    const items = useMemo(
        () => data?.pages.flatMap((p) => p.services) ?? [],
        [data]
    );

    useEffect(() => {
        if (initialService && initialService.id === value) {
            setSelectedServiceCache(initialService);
        }
    }, [initialService, value]);

    useEffect(() => {
        if (!value) {
            setSelectedServiceCache(null);
            return;
        }
        const found = items.find((s) => s.id === value);
        if (found) {
            setSelectedServiceCache({
                id: found.id,
                name: found.name,
                slug: found.slug,
                type: found.type,
                description: found.description,
            });
        }
    }, [value, items]);

    const formattedItems = useMemo(
        () =>
            items.map((item) => ({
                id: item.id,
                slug: item.slug,
                label: item,
            })),
        [items]
    );

    const selectedService = useMemo(() => {
        if (!value) return null;
        const found = items.find((s) => s.id === value);
        if (found) return found;
        if (selectedServiceCache && selectedServiceCache.id === value) {
            return selectedServiceCache;
        }
        if (initialService && initialService.id === value) {
            return initialService;
        }
        return null;
    }, [value, items, selectedServiceCache, initialService]);

    const displayLabel = selectedService
        ? selectedService.name
        : fallbackLabel?.trim()
            ? fallbackLabel.trim()
            : value && UUID_REGEX.test(value)
                ? "Loading service..."
                : "";

    useEffect(() => {
        if (disabled) {
            setOpen(false);
            setSearchTerm(displayLabel);
            return;
        }
        if (!open) {
            setSearchTerm(displayLabel);
        }
    }, [open, disabled, displayLabel]);

    useEffect(() => {
        if (!open || disabled) return;
        debounceSearch(searchTerm);
    }, [debounceSearch, open, disabled, searchTerm]);

    useEffect(() => {
        if (inView && open && !disabled && hasNextPage && !isFetchingNextPage) {
            void fetchNextPage();
        }
    }, [inView, open, disabled, hasNextPage, isFetchingNextPage, fetchNextPage]);

    const handleOpenChange = (isOpen: boolean) => {
        if (disabled) {
            setOpen(false);
            return;
        }
        setOpen(isOpen);
        debounceSearch.cancel();

        if (isOpen) {
            setSearchTerm("");
            setDebouncedSearchTerm("");
        } else {
            setSearchTerm(displayLabel);
            setDebouncedSearchTerm("");
            onBlur?.();
        }
    };

    const handleSelect = (selectedValue: string | null) => {
        if (disabled) return;
        debounceSearch.cancel();

        const raw = selectedValue ?? "";
        const matchedService = items.find(
            (s) => s.id === raw || s.slug === raw
        );

        if (matchedService) {
            onChange(matchedService.id);
            setSelectedServiceCache({
                id: matchedService.id,
                name: matchedService.name,
                slug: matchedService.slug,
                type: matchedService.type,
                description: matchedService.description,
            });
            setSearchTerm(matchedService.name);
            setDebouncedSearchTerm("");
            setOpen(false);
            onBlur?.();
            return;
        }

        if (!raw) {
            onChange("");
            setSelectedServiceCache(null);
            setSearchTerm("");
            setDebouncedSearchTerm("");
        }
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (disabled) return;
        debounceSearch.cancel();
        onChange("");
        setSelectedServiceCache(null);
        setSearchTerm("");
        setDebouncedSearchTerm("");
        onBlur?.();
    };

    return (
        <div className="space-y-2">
            <Combobox
                items={formattedItems}
                value={value}
                onValueChange={handleSelect}
                open={disabled ? false : open}
                onOpenChange={handleOpenChange}
                disabled={disabled}
            >
                <div
                    className={cn(
                        "relative flex w-full items-center",
                        disabled && "cursor-not-allowed opacity-75",
                        className
                    )}
                >
                    <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 z-10 h-4 w-4 -translate-y-1/2" />
                    <ComboboxInput
                        disabled={disabled}
                        title={selectedService?.name ?? displayLabel}
                        placeholder={
                            selectedService && !open ? selectedService.name : placeholder
                        }
                        value={searchTerm}
                        onChange={(e) => {
                            if (disabled) return;
                            setSearchTerm(e.target.value);
                            if (!open) setOpen(true);
                        }}
                        className="h-10 w-full max-w-none pr-14 pl-9 text-sm shadow-2xs transition-colors focus-visible:ring-2 [&>input]:w-full **:data-[slot=input-group]:w-full"
                    />

                    <div className="absolute top-1/2 right-2.5 z-10 flex -translate-y-1/2 items-center gap-1">
                        {value && !disabled && (
                            <button
                                type="button"
                                onClick={handleClear}
                                aria-label="Clear selection"
                                className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-sm p-1"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                        <ChevronsUpDown className="text-muted-foreground h-4 w-4 shrink-0 opacity-50" />
                    </div>
                </div>

                {!disabled && (
                    <ComboboxContent className="bg-popover w-(--anchor-width,var(--radix-popover-trigger-width,100%)) min-w-[320px] overflow-hidden rounded-lg border p-1 shadow-lg">
                        <ComboboxList className="max-h-75 overflow-y-auto overscroll-contain p-1">
                            {isLoading ? (
                                <div className="space-y-2 p-2">
                                    {Array.from({ length: 3 }).map((_, idx) => (
                                        <div key={idx} className="flex items-center gap-3">
                                            <Skeleton className="h-8 w-8 rounded-md" />
                                            <div className="flex-1 space-y-1.5">
                                                <Skeleton className="h-3.5 w-28" />
                                                <Skeleton className="h-3 w-40" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : formattedItems.length === 0 ? (
                                <ComboboxEmpty className="flex flex-col items-center justify-center py-8 text-center">
                                    <div className="bg-muted mb-2 rounded-full p-2.5">
                                        <Wrench className="text-muted-foreground h-5 w-5" />
                                    </div>
                                    <p className="text-foreground text-sm font-medium">
                                        No services found
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                        Try adjusting your search term.
                                    </p>
                                </ComboboxEmpty>
                            ) : (
                                <>
                                    {formattedItems.map((item) => (
                                        <ServiceItem
                                            key={item.id}
                                            id={item.id}
                                            name={item.label.name}
                                            slug={item.label.slug}
                                            type={item.label.type ?? type}
                                            description={item.label.description ?? undefined}
                                        />
                                    ))}

                                    <div ref={ref} className="py-2 text-center">
                                        {isFetchingNextPage ? (
                                            <div className="text-muted-foreground flex items-center justify-center gap-2 text-xs">
                                                <Spinner className="h-3.5 w-3.5" />
                                                <span>Loading more...</span>
                                            </div>
                                        ) : hasNextPage ? (
                                            <span className="text-muted-foreground text-xs">
                                                Scroll for more
                                            </span>
                                        ) : null}
                                    </div>
                                </>
                            )}
                        </ComboboxList>
                    </ComboboxContent>
                )}
            </Combobox>

            {selectedService && (
                <div className="border-border/60 bg-muted/20 flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs">
                    <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                            <span className="font-medium">{selectedService.name}</span>
                            <span className="text-muted-foreground font-mono">
                                /{selectedService.slug}
                            </span>
                            {(selectedService.type ?? type) && (
                                <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 font-mono text-[10px]">
                                    {selectedService.type ?? type}
                                </span>
                            )}
                        </div>
                        {selectedService.description && (
                            <p className="text-muted-foreground line-clamp-2">
                                {selectedService.description}
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}