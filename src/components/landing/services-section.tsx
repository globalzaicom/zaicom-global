"use client";

import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useInView } from "react-intersection-observer";
import { AlertCircle, Briefcase, Loader2, Search, SearchX } from "lucide-react";
import { useTRPC } from "@/trpc/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DirectoryCard } from "@/components/directory-card";

export interface ServicesSectionProps {
  slug?: string;
  isActive?: boolean;
  limit?: number;
  title?: string;
  searchPlaceholder?: string;
  defaultDescription?: string;
  cardActionText?: string;
}

export function ServicesSection({
  slug,
  isActive = true,
  limit = 9,
  title = "Explore our services",
  searchPlaceholder = "Search GST, ITR, registration…",
  defaultDescription = "Explore details, offerings, and compliance support for this service.",
  cardActionText = "View service details",
}: ServicesSectionProps) {
  const trpc = useTRPC();
  const { ref, inView } = useInView({ rootMargin: "200px" });

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const activeQuery = debouncedQuery.trim();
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

  const services = useMemo(
    () => data?.pages.flatMap((page) => page.services) ?? [],
    [data],
  );

  const handleClearSearch = () => {
    setQuery("");
    setDebouncedQuery("");
  };

  return (
    <section id="services" className="scroll-mt-20 bg-muted/40 py-14 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Heading + Search Bar */}
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <h2 className="text-3xl sm:text-4xl font-semibold text-foreground tracking-tight">
            {title}
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setDebouncedQuery(query);
            }}
            className="flex w-full md:max-w-md items-center rounded-xl border border-input bg-card p-1.5 shadow-xs focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 transition-all"
          >
            <Search className="h-4 w-4 text-muted-foreground ml-2.5 shrink-0" />
            <Input
              type="search"
              aria-label="Search services"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="border-0 shadow-none focus-visible:ring-0 text-xs sm:text-sm h-8 bg-transparent text-foreground placeholder:text-muted-foreground"
            />
            <Button
              type="submit"
              className="rounded-lg text-xs font-semibold px-3.5 sm:px-4 h-8 shrink-0"
            >
              Search
            </Button>
          </form>
        </div>

        {/* Service Cards Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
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
          <div className="border-destructive/20 bg-destructive/5 flex flex-col items-center justify-center rounded-2xl border px-6 py-14 text-center">
            <div className="bg-destructive/10 text-destructive flex h-12 w-12 items-center justify-center rounded-full">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h3 className="text-foreground mt-4 text-lg font-semibold">
              Failed to load services
            </h3>
            <p className="text-muted-foreground mt-1 max-w-sm text-sm">
              Something went wrong while fetching services. Please try again.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              className="mt-5"
            >
              Try again
            </Button>
          </div>
        ) : services.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-14 text-center">
            <div className="bg-muted text-muted-foreground mx-auto flex h-12 w-12 items-center justify-center rounded-full">
              {hasSearchFilter ? (
                <SearchX className="h-6 w-6" />
              ) : (
                <Briefcase className="h-6 w-6" />
              )}
            </div>
            <p className="mt-3 text-sm font-medium text-foreground">
              {hasSearchFilter
                ? `No services found matching "${activeQuery}".`
                : "No services available right now."}
            </p>
            {hasSearchFilter && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleClearSearch}
                className="mt-4"
              >
                Clear search
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {services.map((service) => (
                <DirectoryCard
                  key={service.id}
                  name={service.name}
                  description={service.description ?? defaultDescription}
                  action={cardActionText}
                  href={`/services/${service.slug}`}
                >
                  {service.isActive === false && (
                    <span className="text-sm text-muted-foreground">
                      Inactive
                    </span>
                  )}
                </DirectoryCard>
              ))}
            </div>

            {/* Sentinel & Pagination Footer */}
            <div
              ref={ref}
              className="mt-8 flex h-12 flex-col items-center justify-center"
            >
              {isFetchingNextPage ? (
                <div className="border-border/60 bg-background/80 text-muted-foreground inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs sm:text-sm shadow-sm backdrop-blur-sm">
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
          </>
        )}
      </div>
    </section>
  );
}
