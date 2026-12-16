"use client";

import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useInView } from "react-intersection-observer";
import Link from "next/link";
import {
    AlertCircle,
    ArrowUpRight,
    Loader2,
    Receipt,
    SearchX,
    ShoppingBag,
} from "lucide-react";

import { useTRPC } from "@/trpc/client";
import { SearchInput } from "@/components/filter/search-input";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function formatAmount(value: { toString(): string } | number): string {
    const num = typeof value === "number" ? value : Number(value.toString());
    if (Number.isNaN(num)) {
        return value.toString();
    }
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(num);
}

function formatDate(date: Date | string): string {
    const parsed = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(parsed.getTime())) {
        return "";
    }
    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
    }).format(parsed);
}

function formatStatusLabel(status: string): string {
    return status
        .toLowerCase()
        .split("_")
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
}

function getStatusVariant(
    status: string
): "default" | "secondary" | "destructive" | "outline" {
    switch (status.toUpperCase()) {
        case "COMPLETED":
        case "PAID":
        case "DELIVERED":
            return "default";
        case "CANCELLED":
        case "FAILED":
        case "REFUNDED":
            return "destructive";
        case "PENDING":
        case "IN_PROGRESS":
        case "PROCESSING":
            return "secondary";
        default:
            return "outline";
    }
}

export function ListOrders() {
    const { ref, inView } = useInView({
        rootMargin: "200px",
    });
    const trpc = useTRPC();

    const [search, setSearch] = useState<string>("");
    const [debouncedSearch, setDebouncedSearch] = useState<string>("");
    const limit = 12;

    const activeQuery = debouncedSearch.trim();
    const hasSearchFilter = activeQuery.length > 0;

    const infinite = trpc.protected.order.filterOrder.infiniteQueryOptions(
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

    const orders = useMemo(() => {
        if (!data?.pages) return [];
        return data.pages.flatMap((page) => page.orders);
    }, [data]);

    const handleClearSearch = () => {
        setSearch("");
        setDebouncedSearch("");
    };

    return (
        <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {/* Header & Search Bar Section */}
            <div className="flex flex-col gap-6 border-b border-border/60 pb-8 md:flex-row md:items-end md:justify-between">
                <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                        <Receipt className="h-3.5 w-3.5" />
                        <span>Orders</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                            Your Orders
                        </h1>
                        {!isLoading && orders.length > 0 && (
                            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                                {orders.length}
                                {hasNextPage ? "+" : ""}
                            </span>
                        )}
                    </div>
                    <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
                        Track your service orders, payment statuses, and checkout details.
                    </p>
                </div>

                {/* Search Wrapper */}
                <div className="w-full md:w-96">
                    <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onDebouncedChange={setDebouncedSearch}
                        onSearch={setDebouncedSearch}
                        debounceMs={300}
                        placeholder="Search orders..."
                        aria-label="Search orders"
                    />
                </div>
            </div>

            {/* Main Content Area */}
            <div className="mt-8">
                {/* 1. Initial / Search Loading Skeleton */}
                {isLoading ? (
                    <div className="grid grid-cols-1 gap-5 py-4 md:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="flex h-52 flex-col justify-between rounded-2xl border border-border/50 bg-card/50 p-6 animate-pulse"
                            >
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="h-10 w-10 rounded-xl bg-muted" />
                                        <div className="h-5 w-16 rounded-full bg-muted" />
                                    </div>
                                    <div className="h-5 w-2/3 rounded-md bg-muted" />
                                    <div className="h-3.5 w-4/5 rounded bg-muted/70" />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="h-4 w-20 rounded bg-muted/50" />
                                    <div className="h-3 w-24 rounded bg-muted/50" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : isError ? (
                    /* 2. Error State */
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/20 bg-destructive/5 px-6 py-16 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                            <AlertCircle className="h-6 w-6" />
                        </div>
                        <h3 className="mt-4 text-lg font-semibold text-foreground">
                            Failed to load orders
                        </h3>
                        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                            Something went wrong while fetching your orders. Please try again.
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
                ) : orders.length === 0 ? (
                    /* 3. Empty State */
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-20 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
                            {hasSearchFilter ? (
                                <SearchX className="h-7 w-7" />
                            ) : (
                                <ShoppingBag className="h-7 w-7" />
                            )}
                        </div>
                        <h3 className="mt-4 text-lg font-semibold text-foreground">
                            {hasSearchFilter
                                ? `No matches for "${activeQuery}"`
                                : "No orders found"}
                        </h3>
                        <p className="mt-1 max-w-md text-sm text-muted-foreground">
                            {hasSearchFilter
                                ? "Try checking for typos or searching by another order number or service."
                                : "Your orders will appear here once you make a purchase."}
                        </p>
                        {hasSearchFilter && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={handleClearSearch}
                                className="mt-6"
                            >
                                Clear search
                            </Button>
                        )}
                    </div>
                ) : (
                    /* 4. Populated Grid */
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {orders.map((order) => (
                            <Card
                                key={order.id}
                                className="group relative flex flex-col justify-between overflow-hidden border-border/60 bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                            >
                                <CardHeader className="space-y-3 pb-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                            <Receipt className="h-5 w-5" />
                                        </div>

                                        <Badge variant={getStatusVariant(String(order.status))}>
                                            {formatStatusLabel(String(order.status))}
                                        </Badge>
                                    </div>

                                    <div className="space-y-1">
                                        <CardTitle className="line-clamp-1 text-lg font-semibold tracking-tight group-hover:text-primary">
                                            <Link
                                                href={`/orders/${order.orderNumber}`}
                                                className="after:absolute after:inset-0 focus:outline-none"
                                            >
                                                Order #{order.orderNumber}
                                            </Link>
                                        </CardTitle>
                                        <CardDescription className="line-clamp-1 text-sm">
                                            {order.service.name}
                                        </CardDescription>
                                    </div>
                                </CardHeader>

                                <CardContent className="space-y-2.5 pb-4">
                                    <div className="flex items-baseline justify-between">
                                        <span className="text-xs text-muted-foreground">Total</span>
                                        <span className="text-base font-semibold tabular-nums text-foreground">
                                            {formatAmount(order.amount)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                                        <span>Created {formatDate(order.createdAt)}</span>
                                        <span
                                            className="max-w-30 truncate font-mono"
                                            title={order.checkoutId}
                                        >
                                            {order.checkoutId}
                                        </span>
                                    </div>
                                </CardContent>

                                <CardFooter className="flex items-center justify-between border-t border-border/50 pt-3.5 text-xs font-medium text-muted-foreground">
                                    <span className="transition-colors group-hover:text-primary">
                                        View order details
                                    </span>
                                    <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {/* Sentinel & Pagination Footer */}
            {!isLoading && orders.length > 0 && (
                <div
                    ref={ref}
                    className="mt-8 flex h-16 flex-col items-center justify-center"
                >
                    {isFetchingNextPage ? (
                        <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/80 px-4 py-1.5 text-sm text-muted-foreground shadow-sm backdrop-blur-sm">
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                            <span>Loading more orders...</span>
                        </div>
                    ) : !hasNextPage ? (
                        <div className="flex items-center gap-3 text-xs text-muted-foreground/70">
                            <span className="h-px w-12 bg-border" />
                            <span>You&apos;ve reached the end</span>
                            <span className="h-px w-12 bg-border" />
                        </div>
                    ) : null}
                </div>
            )}
        </section>
    );
}