"use client";

import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useInView } from "react-intersection-observer";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Briefcase,
  Loader2,
  Search,
  SearchX,
} from "lucide-react";
import { useTRPC } from "@/trpc/client";
import { Input } from "@/components/ui/input";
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
  title = "Our Services",
  searchPlaceholder = "Search GST, ITR, Company Registration...",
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
      void fetchNextPage();
    }
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const services = useMemo(
    () => data?.pages.flatMap((page) => page.services) ?? [],
    [data]
  );

  const handleClearSearch = () => {
    setQuery("");
    setDebouncedQuery("");
  };

  return (
    <section
      id="services"
      className="relative w-full overflow-hidden bg-background py-10 sm:py-12 lg:py-16"
    >
      {/* Right Ambient Primary Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 right-0 h-72 w-72 sm:h-96 sm:w-96 rounded-full bg-primary/15 blur-3xl"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Heading + Search Bar */}
        <div className="max-w-md space-y-4 mb-8 sm:mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
            {title}
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setDebouncedQuery(query);
            }}
            className="flex items-center rounded-xl border border-input bg-card p-1.5 shadow-xs focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 transition-all"
          >
            <Search className="h-4 w-4 text-muted-foreground ml-2.5 shrink-0" />
            <Input
              type="text"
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
                <Card
                  key={service.id}
                  className="group rounded-2xl border-border/60 bg-card text-card-foreground relative flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-200"
                >
                  <CardHeader className="space-y-3 pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        <Briefcase className="h-5 w-5" />
                      </div>
                      {typeof service.isActive === "boolean" && (
                        <Badge
                          variant={service.isActive ? "secondary" : "outline"}
                          className="text-[11px]"
                        >
                          {service.isActive ? "Active" : "Inactive"}
                        </Badge>
                      )}
                    </div>

                    <CardTitle className="font-bold text-sm sm:text-base text-foreground tracking-tight group-hover:text-primary transition-colors">
                      <Link
                        href={`/services/${service.slug}`}
                        className="after:absolute after:inset-0 focus:outline-none"
                      >
                        {service.name}
                      </Link>
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="pb-4">
                    <CardDescription className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed line-clamp-2">
                      {service.description ?? defaultDescription}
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