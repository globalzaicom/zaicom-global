"use client";

import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useInView } from "react-intersection-observer";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Loader2,
  SearchX,
  LayoutGrid,
  AlertCircle,
  Pencil,
} from "lucide-react";

import { useTRPC } from "@/trpc/client";
import { SearchInput } from "@/components/filter/search-input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DirectoryCard } from "@/components/directory-card";
import { CreateServiceFormDialog } from "@/components/service/create-service-form-dialog";

export interface ListServiceProps {
  canCreate?: boolean;
  canUpdate?: boolean;
  slug?: string;
  isActive?: boolean;

  // Puck-configurable props
  badgeText?: string;
  title?: string;
  description?: string;
  searchPlaceholder?: string;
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

export function ListService({
  canCreate = false,
  canUpdate = false,
  slug,
  isActive,
  badgeText = "Directory",
  title = "Browse Services",
  description = "Find help with GST, income tax, company registration and more.",
  searchPlaceholder = "Search services...",
  cardActionText = "View service details",
  defaultDescription = "Explore details, offerings, and resources for this service.",
  showSearch = true,
  showCount = true,
  limit = 12,
  columns = 3,
  isEditorPreview = false,
}: ListServiceProps) {
  const router = useRouter();
  const { ref, inView } = useInView({
    rootMargin: "200px",
  });
  const trpc = useTRPC();

  const [search, setSearch] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);

  const activeQuery = debouncedSearch.trim();
  const hasSearchFilter = activeQuery.length > 0;

  const infinite = trpc.public.service.filterServices.infiniteQueryOptions(
    {
      limit,
      direction: "forward",
      search: hasSearchFilter ? activeQuery : undefined,
      slug: slug || undefined,
      isActive,
    },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      initialCursor: undefined,
    },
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
      void fetchNextPage();
    }
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const services = useMemo(() => {
    return data?.pages.flatMap((p) => p.services) ?? [];
  }, [data]);

  const handleClearSearch = () => {
    setSearch("");
    setDebouncedSearch("");
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Action Row */}
      {canCreate && !isEditorPreview && (
        <div className="mb-4 flex justify-end">
          <CreateServiceFormDialog
            open={isCreateOpen}
            onOpenChange={setIsCreateOpen}
            slug={slug}
            onSuccess={() => {
              void refetch();
            }}
          />
        </div>
      )}

      {/* Header & Search Bar Section */}
      <div className="flex flex-col gap-6 rounded-2xl border border-emerald-800/10 bg-emerald-50/60 p-5 sm:p-8 dark:bg-emerald-950/30 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          {badgeText && (
            <div className="inline-flex items-center gap-2 text-xs uppercase font-semibold tracking-widest text-emerald-800 dark:text-emerald-300">
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>{badgeText}</span>
            </div>
          )}
          <div className="flex items-center gap-3">
            <h1 className="text-foreground text-3xl font-semibold tracking-tight sm:text-4xl">
              {title}
            </h1>
            {showCount && !isLoading && services.length > 0 && (
              <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-semibold">
                {services.length}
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
                    <div className="bg-muted h-9 w-9 rounded-lg" />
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
              Failed to load services
            </h3>
            <p className="text-muted-foreground mt-1 max-w-sm text-sm">
              Something went wrong while fetching the directory. Please try
              again.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              className="mt-6"
            >
              Try again
            </Button>
          </div>
        ) : services.length === 0 ? (
          <div className="border-border bg-muted/20 flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-20 text-center">
            <div className="bg-muted text-muted-foreground flex h-14 w-14 items-center justify-center rounded-full">
              {hasSearchFilter ? (
                <SearchX className="h-7 w-7" />
              ) : (
                <Briefcase className="h-7 w-7" />
              )}
            </div>
            <h3 className="text-foreground mt-4 text-lg font-semibold">
              {hasSearchFilter
                ? `No matches for "${activeQuery}"`
                : "No services available"}
            </h3>
            <p className="text-muted-foreground mt-1 max-w-md text-sm">
              {hasSearchFilter
                ? "Try checking for typos or using broader keywords."
                : "Services will appear here once they are added."}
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
                <CreateServiceFormDialog
                  open={isCreateOpen}
                  onOpenChange={setIsCreateOpen}
                  slug={slug}
                  onSuccess={() => {
                    void refetch();
                  }}
                />
              )
            )}
          </div>
        ) : (
          <div className={`grid gap-5 ${GRID_COLS[columns]}`}>
            {services.map((service) => (
              <DirectoryCard
                key={service.id}
                name={service.name}
                description={service.description ?? defaultDescription}
                action={cardActionText}
                href={isEditorPreview ? undefined : `/services/${service.slug}`}
              >
                <div className="flex items-center gap-1.5">
                  {(canUpdate || service.isActive === false) &&
                    typeof service.isActive === "boolean" && (
                      <Badge
                        variant={service.isActive ? "secondary" : "outline"}
                        className="text-[11px]"
                      >
                        {service.isActive ? "Active" : "Inactive"}
                      </Badge>
                    )}

                  {canUpdate && !isEditorPreview && (
                    <div className="relative z-10 flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-foreground h-8 w-8"
                        aria-label={`Edit ${service.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/services/${service.slug}/settings`);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </DirectoryCard>
            ))}
          </div>
        )}
      </div>

      {/* Sentinel & Pagination Footer */}
      {!isLoading && services.length > 0 && (
        <div
          ref={ref}
          className="mt-8 flex h-16 flex-col items-center justify-center"
        >
          {isFetchingNextPage ? (
            <div className="border-border/60 bg-background/80 text-muted-foreground inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm shadow-sm backdrop-blur-sm">
              <Loader2 className="text-primary h-4 w-4 animate-spin" />
              <span>Loading more services...</span>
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
    </section>
  );
}
