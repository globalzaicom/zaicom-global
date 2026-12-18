"use client";

import * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { useTRPC } from "@/trpc/client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useDebounceCallback } from "usehooks-ts";
import { useInView } from "react-intersection-observer";
import { ChevronsUpDown, FolderX, Search, X } from "lucide-react";

import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxList,
} from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { CategoryItem } from "@/components/combobox/item/category-item";
import { cn } from "@/lib/utils";

export interface CategorySummary {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
}

interface CategoryComboboxProps {
    value: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    /** Pre-resolved category metadata (e.g. from route slug beyond pagination limit) */
    initialCategory?: CategorySummary | null;
    /** Fallback label shown while category metadata is resolving */
    fallbackLabel?: string;
}

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function CategoryCombobox({
    value,
    onChange,
    onBlur,
    placeholder = "Select a category...",
    className,
    disabled = false,
    initialCategory = null,
    fallbackLabel,
}: CategoryComboboxProps) {
    const trpc = useTRPC();
    const [open, setOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const [selectedCategoryCache, setSelectedCategoryCache] =
        useState<CategorySummary | null>(initialCategory);

    const debounceSearch = useDebounceCallback(setDebouncedSearchTerm, 300);
    const { ref, inView } = useInView();

    const infinite = trpc.public.category.filterCategories.infiniteQueryOptions(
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
        () => data?.pages.flatMap((p) => p.categories) ?? [],
        [data]
    );

    useEffect(() => {
        if (initialCategory && initialCategory.id === value) {
            setSelectedCategoryCache(initialCategory);
        }
    }, [initialCategory, value]);

    useEffect(() => {
        if (!value) {
            setSelectedCategoryCache(null);
            return;
        }
        const found = items.find((c) => c.id === value);
        if (found) {
            setSelectedCategoryCache({
                id: found.id,
                name: found.name,
                slug: found.slug,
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

    const selectedCategory = useMemo(() => {
        if (!value) return null;
        const found = items.find((c) => c.id === value);
        if (found) return found;
        if (selectedCategoryCache && selectedCategoryCache.id === value) {
            return selectedCategoryCache;
        }
        if (initialCategory && initialCategory.id === value) {
            return initialCategory;
        }
        return null;
    }, [value, items, selectedCategoryCache, initialCategory]);

    const displayLabel = selectedCategory
        ? selectedCategory.name
        : fallbackLabel?.trim()
          ? fallbackLabel.trim()
          : value && UUID_REGEX.test(value)
            ? "Loading category..."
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
        const matchedCategory = items.find(
            (c) => c.id === raw || c.slug === raw
        );

        if (matchedCategory) {
            onChange(matchedCategory.id);
            setSelectedCategoryCache({
                id: matchedCategory.id,
                name: matchedCategory.name,
                slug: matchedCategory.slug,
                description: matchedCategory.description,
            });
            setSearchTerm(matchedCategory.name);
            setDebouncedSearchTerm("");
            setOpen(false);
            onBlur?.();
            return;
        }

        if (!raw) {
            onChange("");
            setSelectedCategoryCache(null);
            setSearchTerm("");
            setDebouncedSearchTerm("");
        }
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (disabled) return;
        debounceSearch.cancel();
        onChange("");
        setSelectedCategoryCache(null);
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
                        title={selectedCategory?.name ?? displayLabel}
                        placeholder={
                            selectedCategory && !open ? selectedCategory.name : placeholder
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
                    <ComboboxContent className="bg-popover w-[var(--anchor-width,var(--radix-popover-trigger-width,100%))] min-w-[320px] overflow-hidden rounded-lg border p-1 shadow-lg">
                        <ComboboxList className="max-h-[300px] overflow-y-auto overscroll-contain p-1">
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
                                        <FolderX className="text-muted-foreground h-5 w-5" />
                                    </div>
                                    <p className="text-foreground text-sm font-medium">
                                        No categories found
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                        Try adjusting your search term.
                                    </p>
                                </ComboboxEmpty>
                            ) : (
                                <>
                                    {formattedItems.map((item) => (
                                        <CategoryItem
                                            key={item.id}
                                            id={item.id}
                                            name={item.label.name}
                                            slug={item.label.slug}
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

            {selectedCategory && (
                <div className="border-border/60 bg-muted/20 flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs">
                    <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                            <span className="font-medium">{selectedCategory.name}</span>
                            <span className="text-muted-foreground font-mono">
                                /{selectedCategory.slug}
                            </span>
                        </div>
                        {selectedCategory.description && (
                            <p className="text-muted-foreground line-clamp-2">
                                {selectedCategory.description}
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}