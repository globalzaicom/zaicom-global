"use client";

import * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { useTRPC } from "@/trpc/client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useDebounceCallback } from "usehooks-ts";
import { useInView } from "react-intersection-observer";
import { ChevronsUpDown, Package, Search, X } from "lucide-react";

import type { OrderState } from "@/generated/prisma/enums";
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxList,
} from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { OrderItem } from "@/components/combobox/item/order-item";
import { cn } from "@/lib/utils";

export interface OrderSummary {
    id: string;
    serviceName: string;
    orderNumber: number;
    status: OrderState;
}

interface OrderComboboxProps {
    value: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    /** Pre-resolved order metadata (e.g. from route param beyond pagination limit) */
    initialOrder?: OrderSummary | null;
    /** Fallback label shown while order metadata is resolving */
    fallbackLabel?: string;
}

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ORDER_STATUS_STYLES: Record<OrderState, string> = {
    PLACED: "bg-muted text-muted-foreground",
    PAID: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    IN_PROGRESS: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    COMPLETED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    CANCELLED: "bg-destructive/15 text-destructive",
};

const ORDER_STATUS_LABELS: Record<OrderState, string> = {
    PLACED: "Placed",
    PAID: "Paid",
    IN_PROGRESS: "In Progress",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
};

export function OrderCombobox({
                                  value,
                                  onChange,
                                  onBlur,
                                  placeholder = "Select an order...",
                                  className,
                                  disabled = false,
                                  initialOrder = null,
                                  fallbackLabel,
                              }: OrderComboboxProps) {
    const trpc = useTRPC();
    const [open, setOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const [selectedOrderCache, setSelectedOrderCache] =
        useState<OrderSummary | null>(initialOrder);

    const debounceSearch = useDebounceCallback(setDebouncedSearchTerm, 300);
    const { ref, inView } = useInView();

    const infinite = trpc.protected.order.filterOrder.infiniteQueryOptions(
        {
            limit: 10,
            direction: "forward",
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
        () => data?.pages.flatMap((p) => p.orders) ?? [],
        [data]
    );

    useEffect(() => {
        if (initialOrder && initialOrder.id === value) {
            setSelectedOrderCache(initialOrder);
        }
    }, [initialOrder, value]);

    useEffect(() => {
        if (!value) {
            setSelectedOrderCache(null);
            return;
        }
        const found = items.find((o) => o.id === value);
        if (found) {
            setSelectedOrderCache({
                id: found.id,
                serviceName: found.service.name,
                orderNumber: found.orderNumber,
                status: found.status,
            });
        }
    }, [value, items]);

    const formattedItems = useMemo(
        () =>
            items.map((item) => ({
                id: item.id,
                orderNumber: item.orderNumber,
                label: item,
            })),
        [items]
    );

    const selectedOrder = useMemo<OrderSummary | null>(() => {
        if (!value) return null;
        const found = items.find((o) => o.id === value);
        if (found) {
            return {
                id: found.id,
                serviceName: found.service.name,
                orderNumber: found.orderNumber,
                status: found.status,
            };
        }
        if (selectedOrderCache && selectedOrderCache.id === value) {
            return selectedOrderCache;
        }
        if (initialOrder && initialOrder.id === value) {
            return initialOrder;
        }
        return null;
    }, [value, items, selectedOrderCache, initialOrder]);

    const formatOrderLabel = (order: OrderSummary) =>
        `${order.serviceName} (#${order.orderNumber})`;

    const displayLabel = selectedOrder
        ? formatOrderLabel(selectedOrder)
        : fallbackLabel?.trim()
            ? fallbackLabel.trim()
            : value && UUID_REGEX.test(value)
                ? "Loading order..."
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
        const matchedOrder = items.find(
            (o) => o.id === raw || String(o.orderNumber) === raw
        );

        if (matchedOrder) {
            const summary: OrderSummary = {
                id: matchedOrder.id,
                serviceName: matchedOrder.service.name,
                orderNumber: matchedOrder.orderNumber,
                status: matchedOrder.status,
            };
            onChange(matchedOrder.id);
            setSelectedOrderCache(summary);
            setSearchTerm(formatOrderLabel(summary));
            setDebouncedSearchTerm("");
            setOpen(false);
            onBlur?.();
            return;
        }

        if (!raw) {
            onChange("");
            setSelectedOrderCache(null);
            setSearchTerm("");
            setDebouncedSearchTerm("");
        }
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (disabled) return;
        debounceSearch.cancel();
        onChange("");
        setSelectedOrderCache(null);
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
                        title={selectedOrder ? formatOrderLabel(selectedOrder) : displayLabel}
                        placeholder={
                            selectedOrder && !open
                                ? formatOrderLabel(selectedOrder)
                                : placeholder
                        }
                        value={searchTerm}
                        onChange={(e) => {
                            if (disabled) return;
                            setSearchTerm(e.target.value);
                            if (!open) setOpen(true);
                        }}
                        className="h-10 w-full max-w-none pr-14 pl-9 text-sm shadow-2xs transition-colors focus-visible:ring-2 [&>input]:w-full [&_[data-slot=input-group]]:w-full"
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
                                        <Package className="text-muted-foreground h-5 w-5" />
                                    </div>
                                    <p className="text-foreground text-sm font-medium">
                                        No orders found
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                        Try adjusting your search term.
                                    </p>
                                </ComboboxEmpty>
                            ) : (
                                <>
                                    {formattedItems.map((item) => (
                                        <OrderItem
                                            key={item.id}
                                            id={item.id}
                                            serviceName={item.label.service.name}
                                            orderNumber={item.label.orderNumber}
                                            status={item.label.status}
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

            {selectedOrder && (
                <div className="border-border/60 bg-muted/20 flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs">
                    <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                            <span className="font-medium">
                                {selectedOrder.serviceName}
                            </span>
                            <span className="text-muted-foreground font-mono">
                                #{selectedOrder.orderNumber}
                            </span>
                            <span
                                className={cn(
                                    "rounded px-1.5 py-0.5 font-mono text-[10px] font-medium",
                                    ORDER_STATUS_STYLES[selectedOrder.status]
                                )}
                            >
                                {ORDER_STATUS_LABELS[selectedOrder.status]}
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}