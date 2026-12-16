"use client";

import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useInView } from "react-intersection-observer";
import {
  FolderOpen,
  Loader2,
  SearchX,
  Sparkles,
  AlertCircle,
  Plus,
  ArrowUpRight,
  Pencil,
  Trash2,
} from "lucide-react";
import Link from "next/link";

import { useTRPC } from "@/trpc/client";
import { SearchInput } from "@/components/filter/search-input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  EditCategoryDialog,
  type EditableCategory,
} from "./edit-category-dialog";
import { DeleteCategoryDialog } from "./delete-category-dialog";

export interface ListCategoryProps {
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  onAddCategory?: () => void;
  onEditCategory?: (category: EditableCategory) => void;
  onDeleteCategory?: (category: EditableCategory) => void;

  // Puck-configurable props
  badgeText?: string;
  title?: string;
  description?: string;
  searchPlaceholder?: string;
  cardBadgeText?: string;
  cardActionText?: string;
  defaultDescription?: string;
  showSearch?: boolean;
  showCount?: boolean;
  limit?: number;
  columns?: 2 | 3 | 4;
  isEditorPreview?: boolean;
}

const GRID_COLS: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 md:grid-cols-2 lg:grid-cols-4",
};

export function ListCategory({
                               canCreate = false,
                               canUpdate = false,
                               canDelete = false,
                               onAddCategory,
                               onEditCategory,
                               onDeleteCategory,
                               badgeText = "Directory",
                               title = "Browse Categories",
                               description = "Discover topics, filter by keyword, and jump straight into what you need.",
                               searchPlaceholder = "Search categories...",
                               cardBadgeText = "Category",
                               cardActionText = "Explore services",
                               defaultDescription = "Explore curated resources and items in this category.",
                               showSearch = true,
                               showCount = true,
                               limit = 12,
                               columns = 3,
                               isEditorPreview = false,
                             }: ListCategoryProps) {
  const { ref, inView } = useInView({
    rootMargin: "200px",
  });
  const trpc = useTRPC();

  const [search, setSearch] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  const [editingCategory, setEditingCategory] =
      useState<EditableCategory | null>(null);
  const [deletingCategory, setDeletingCategory] =
      useState<EditableCategory | null>(null);

  const activeQuery = debouncedSearch.trim();
  const hasSearchFilter = activeQuery.length > 0;

  const infinite = trpc.public.category.filterCategories.infiniteQueryOptions(
      {
        limit,
        direction: "forward",
        search: hasSearchFilter ? activeQuery : undefined,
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
    isError,
    refetch,
  } = useInfiniteQuery(infinite);

  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const categories = useMemo<EditableCategory[]>(() => {
    return (data?.pages.flatMap((p) => p.categories) ??
        []) as EditableCategory[];
  }, [data]);

  const handleAddClick = () => {
    if (onAddCategory) {
      onAddCategory();
    } else {
      console.log("Add category clicked");
    }
  };

  const handleOpenEdit = (category: EditableCategory) => {
    if (onEditCategory) {
      onEditCategory(category);
      return;
    }
    setEditingCategory(category);
  };

  const handleOpenDelete = (category: EditableCategory) => {
    if (onDeleteCategory) {
      onDeleteCategory(category);
      return;
    }
    setDeletingCategory(category);
  };

  const handleClearSearch = () => {
    setSearch("");
    setDebouncedSearch("");
  };

  const hasRowActions = !isEditorPreview && (canUpdate || canDelete);

  return (
      <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Action Row */}
        {canCreate && !isEditorPreview && (
            <div className="mb-4 flex justify-end">
              <Button
                  type="button"
                  onClick={handleAddClick}
                  className="gap-1.5 shadow-xs"
              >
                <Plus className="h-4 w-4" />
                <span>Add Category</span>
              </Button>
            </div>
        )}

        {/* Header & Search Bar Section */}
        <div className="border-border/60 flex flex-col gap-6 border-b pb-8 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            {badgeText && (
                <div className="bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{badgeText}</span>
                </div>
            )}
            <div className="flex items-center gap-3">
              <h1 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl">
                {title}
              </h1>
              {showCount && !isLoading && categories.length > 0 && (
                  <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-semibold">
                {categories.length}
                    {hasNextPage ? "+" : ""}
              </span>
              )}
            </div>
            {description && (
                <p className="text-muted-foreground max-w-xl text-sm sm:text-base">
                  {description}
                </p>
            )}
          </div>

          {/* Search Wrapper */}
          {showSearch && (
              <div className="w-full md:w-96">
                <SearchInput
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onDebouncedChange={setDebouncedSearch}
                    onSearch={setDebouncedSearch}
                    debounceMs={300}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                />
              </div>
          )}
        </div>

        {/* Main Content Area */}
        <div className="mt-8">
          {isLoading ? (
              <div className={`grid gap-5 py-4 ${GRID_COLS[columns]}`}>
                {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                        key={idx}
                        className="border-border/50 bg-card/50 flex h-52 animate-pulse flex-col justify-between rounded-2xl border p-6"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="bg-muted h-10 w-10 rounded-xl" />
                          <div className="bg-muted h-5 w-16 rounded-full" />
                        </div>
                        <div className="bg-muted h-5 w-2/3 rounded-md" />
                        <div className="space-y-2">
                          <div className="bg-muted/70 h-3.5 w-full rounded" />
                          <div className="bg-muted/70 h-3.5 w-4/5 rounded" />
                        </div>
                      </div>
                      <div className="bg-muted/50 h-4 w-24 rounded" />
                    </div>
                ))}
              </div>
          ) : isError ? (
              <div className="border-destructive/20 bg-destructive/5 flex flex-col items-center justify-center rounded-2xl border px-6 py-16 text-center">
                <div className="bg-destructive/10 text-destructive flex h-12 w-12 items-center justify-center rounded-full">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <h3 className="text-foreground mt-4 text-lg font-semibold">
                  Failed to load categories
                </h3>
                <p className="text-muted-foreground mt-1 max-w-sm text-sm">
                  Something went wrong while fetching the directory. Please try
                  again.
                </p>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => refetch()}
                    className="mt-6"
                >
                  Try again
                </Button>
              </div>
          ) : categories.length === 0 ? (
              <div className="border-border bg-muted/20 flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-20 text-center">
                <div className="bg-muted text-muted-foreground flex h-14 w-14 items-center justify-center rounded-full">
                  {hasSearchFilter ? (
                      <SearchX className="h-7 w-7" />
                  ) : (
                      <FolderOpen className="h-7 w-7" />
                  )}
                </div>
                <h3 className="text-foreground mt-4 text-lg font-semibold">
                  {hasSearchFilter
                      ? `No matches for "${activeQuery}"`
                      : "No categories available"}
                </h3>
                <p className="text-muted-foreground mt-1 max-w-md text-sm">
                  {hasSearchFilter
                      ? "Try checking for typos or using broader keywords."
                      : "Categories will appear here once they are added."}
                </p>
                {hasSearchFilter ? (
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleClearSearch}
                        className="mt-6"
                    >
                      Clear search
                    </Button>
                ) : (
                    canCreate &&
                    !isEditorPreview && (
                        <Button
                            type="button"
                            size="sm"
                            onClick={handleAddClick}
                            className="mt-6 gap-1.5"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Add Category</span>
                        </Button>
                    )
                )}
              </div>
          ) : (
              <div className={`grid gap-5 ${GRID_COLS[columns]}`}>
                {categories.map((category) => (
                    <Card
                        key={category.id}
                        className="group border-border/60 bg-card hover:border-primary/40 relative flex flex-col justify-between overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <CardHeader className="space-y-3 pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground flex h-10 w-10 items-center justify-center rounded-xl transition-colors">
                            <FolderOpen className="h-5 w-5" />
                          </div>

                          <div className="flex items-center gap-1.5">
                            {cardBadgeText && (
                                <Badge variant="secondary" className="text-[11px]">
                                  {cardBadgeText}
                                </Badge>
                            )}

                            {hasRowActions && (
                                <div className="relative z-10 flex items-center gap-1">
                                  {canUpdate && (
                                      <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="text-muted-foreground hover:text-foreground h-8 w-8"
                                          aria-label={`Edit ${category.name}`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleOpenEdit(category);
                                          }}
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                      </Button>
                                  )}
                                  {canDelete && (
                                      <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="text-muted-foreground hover:text-destructive h-8 w-8"
                                          aria-label={`Delete ${category.name}`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleOpenDelete(category);
                                          }}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </Button>
                                  )}
                                </div>
                            )}
                          </div>
                        </div>

                        <CardTitle className="group-hover:text-primary line-clamp-1 text-lg font-semibold tracking-tight">
                          {isEditorPreview ? (
                              <span>{category.name}</span>
                          ) : (
                              <Link
                                  href={`/categories/${category.slug}/services`}
                                  className="after:absolute after:inset-0 focus:outline-none"
                              >
                                {category.name}
                              </Link>
                          )}
                        </CardTitle>
                      </CardHeader>

                      <CardContent className="pb-4">
                        <CardDescription className="line-clamp-2 text-sm leading-relaxed">
                          {category.description ?? defaultDescription}
                        </CardDescription>
                      </CardContent>

                      <CardFooter className="border-border/50 text-muted-foreground flex items-center justify-between border-t pt-3.5 text-xs font-medium">
                  <span className="group-hover:text-primary transition-colors">
                    {cardActionText}
                  </span>
                        <ArrowUpRight className="group-hover:text-primary h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </CardFooter>
                    </Card>
                ))}
              </div>
          )}
        </div>

        {/* Sentinel & Pagination Footer */}
        {!isLoading && categories.length > 0 && (
            <div
                ref={ref}
                className="mt-8 flex h-16 flex-col items-center justify-center"
            >
              {isFetchingNextPage ? (
                  <div className="border-border/60 bg-background/80 text-muted-foreground inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm shadow-sm backdrop-blur-sm">
                    <Loader2 className="text-primary h-4 w-4 animate-spin" />
                    <span>Loading more categories...</span>
                  </div>
              ) : !hasNextPage ? (
                  <div className="text-muted-foreground/70 flex items-center gap-3 text-xs">
                    <span className="bg-border h-px w-12" />
                    <span>You&apos;ve reached the end</span>
                    <span className="bg-border h-px w-12" />
                  </div>
              ) : null}
            </div>
        )}

        {canUpdate && !isEditorPreview && (
            <EditCategoryDialog
                category={editingCategory}
                onOpenChange={(open) => {
                  if (!open) setEditingCategory(null);
                }}
                onSuccess={refetch}
            />
        )}

        {canDelete && !isEditorPreview && (
            <DeleteCategoryDialog
                category={deletingCategory}
                onOpenChange={(open) => {
                  if (!open) setDeletingCategory(null);
                }}
                onSuccess={refetch}
            />
        )}
      </section>
  );
}