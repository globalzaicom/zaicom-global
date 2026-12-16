"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useInView } from "react-intersection-observer";
import { toast } from "sonner";
import {
    AlertCircle,
    Ban,
    CheckCircle2,
    Clock,
    Loader2,
    Mail,
    SearchX,
    ShieldCheck,
    ShieldOff,
    Sparkles,
    UserCheck,
    UserPlus,
    Users,
    XCircle,
} from "lucide-react";

import { useTRPC } from "@/trpc/client";
import { authClient } from "@/lib/auth-client";
import { SearchInput } from "@/components/filter/search-input";
import { BanUserFormDialog } from "@/components/user/ban-user-form-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

export interface UserItem {
    id: string;
    createdAt: Date | string;
    updatedAt: Date | string;
    email: string;
    emailVerified: boolean;
    name: string;
    image: string | null;
    twoFactorEnabled: boolean | null;
    username: string | null;
    displayUsername: string | null;
    role: string | null;
    banReason: string | null;
    banned: boolean | null;
    banExpires: Date | string | null;
}

export interface ListUsersProps {
    canBan?: boolean;
    canCreate?: boolean;

    // Configurable display props matching ListCategory style
    badgeText?: string;
    title?: string;
    description?: string;
    searchPlaceholder?: string;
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

function formatDate(date: Date | string | null | undefined) {
    if (!date) return "—";
    return new Date(date).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function getInitials(name: string, email: string) {
    const source = name?.trim() || email;
    return source
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("");
}

export function ListUsers({
                              canBan = false,
                              canCreate = false,
                              badgeText = "Administration",
                              title = "Browse Users",
                              description = "Inspect user profiles, verification and 2FA status, and manage account bans.",
                              searchPlaceholder = "Search users by name, email, or username...",
                              showSearch = true,
                              showCount = true,
                              limit = 12,
                              columns = 3,
                              isEditorPreview = false,
                          }: ListUsersProps) {
    const { ref, inView } = useInView({
        rootMargin: "200px",
    });
    const trpc = useTRPC();

    const [search, setSearch] = useState<string>("");
    const [debouncedSearch, setDebouncedSearch] = useState<string>("");
    const [unbanningUserId, setUnbanningUserId] = useState<string | null>(null);

    const activeQuery = debouncedSearch.trim();
    const hasSearchFilter = activeQuery.length > 0;

    const infinite = trpc.adminMerchant.user.filterUsers.infiniteQueryOptions(
        {
            limit,
            direction: "forward",
            search: hasSearchFilter ? activeQuery : undefined,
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

    const users = useMemo<UserItem[]>(() => {
        return (data?.pages.flatMap((page) => page.users) ?? []) as UserItem[];
    }, [data]);

    const handleClearSearch = () => {
        setSearch("");
        setDebouncedSearch("");
    };

    const handleUnban = async (userId: string) => {
        setUnbanningUserId(userId);
        try {
            const { error } = await authClient.admin.unbanUser({
                userId,
            });

            if (error) {
                toast.error(error.message ?? "Failed to unban user.");
                return;
            }

            toast.success("User unbanned successfully.");
            await refetch();
        } finally {
            setUnbanningUserId(null);
        }
    };

    return (
        <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {/* Top Action Row */}
            {canCreate && !isEditorPreview && (
                <div className="mb-4 flex justify-end">
                    <Link
                        href="/users/add"
                        className={buttonVariants({ className: "gap-1.5 shadow-xs" })}
                    >
                        <UserPlus className="h-4 w-4" />
                        <span>Create User</span>
                    </Link>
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
                        {showCount && !isLoading && users.length > 0 && (
                            <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-semibold">
                                {users.length}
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
                                className="border-border/50 bg-card/50 flex h-64 animate-pulse flex-col justify-between rounded-2xl border p-6"
                            >
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-muted h-11 w-11 rounded-full" />
                                            <div className="space-y-1.5">
                                                <div className="bg-muted h-4 w-28 rounded" />
                                                <div className="bg-muted/70 h-3 w-36 rounded" />
                                            </div>
                                        </div>
                                        <div className="bg-muted h-5 w-16 rounded-full" />
                                    </div>
                                    <div className="bg-muted/70 h-3.5 w-full rounded" />
                                    <div className="bg-muted/70 h-3.5 w-4/5 rounded" />
                                </div>
                                <div className="bg-muted/50 h-4 w-32 rounded" />
                            </div>
                        ))}
                    </div>
                ) : isError ? (
                    <div className="border-destructive/20 bg-destructive/5 flex flex-col items-center justify-center rounded-2xl border px-6 py-16 text-center">
                        <div className="bg-destructive/10 text-destructive flex h-12 w-12 items-center justify-center rounded-full">
                            <AlertCircle className="h-6 w-6" />
                        </div>
                        <h3 className="text-foreground mt-4 text-lg font-semibold">
                            Failed to load users
                        </h3>
                        <p className="text-muted-foreground mt-1 max-w-sm text-sm">
                            Something went wrong while fetching users. Please try again.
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
                ) : users.length === 0 ? (
                    <div className="border-border bg-muted/20 flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-20 text-center">
                        <div className="bg-muted text-muted-foreground flex h-14 w-14 items-center justify-center rounded-full">
                            {hasSearchFilter ? (
                                <SearchX className="h-7 w-7" />
                            ) : (
                                <Users className="h-7 w-7" />
                            )}
                        </div>
                        <h3 className="text-foreground mt-4 text-lg font-semibold">
                            {hasSearchFilter
                                ? `No matches for "${activeQuery}"`
                                : "No users available"}
                        </h3>
                        <p className="text-muted-foreground mt-1 max-w-md text-sm">
                            {hasSearchFilter
                                ? "Try checking for typos or using broader keywords."
                                : "User accounts will appear here once they are registered."}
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
                    <div className={`grid gap-5 ${GRID_COLS[columns]}`}>
                        {users.map((user) => {
                            const isBanned = Boolean(user.banned);
                            const isUnbanning = unbanningUserId === user.id;

                            return (
                                <Card
                                    key={user.id}
                                    className="group border-border/60 bg-card hover:border-primary/40 flex flex-col justify-between overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                                >
                                    <div>
                                        <CardHeader className="space-y-3 pb-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <Avatar className="h-11 w-11 shrink-0">
                                                        <AvatarImage
                                                            src={user.image ?? undefined}
                                                            alt={user.name}
                                                        />
                                                        <AvatarFallback>
                                                            {getInitials(user.name, user.email)}
                                                        </AvatarFallback>
                                                    </Avatar>

                                                    <div className="min-w-0">
                                                        <CardTitle className="truncate text-base font-semibold tracking-tight">
                                                            {user.name || "Unnamed User"}
                                                        </CardTitle>
                                                        <CardDescription className="flex items-center gap-1 truncate text-xs">
                                                            <Mail className="h-3 w-3 shrink-0" />
                                                            <span className="truncate">{user.email}</span>
                                                        </CardDescription>
                                                    </div>
                                                </div>

                                                <div className="flex shrink-0 flex-col items-end gap-1">
                                                    {isBanned ? (
                                                        <Badge variant="destructive">Banned</Badge>
                                                    ) : (
                                                        <Badge variant="secondary">Active</Badge>
                                                    )}
                                                    <Badge
                                                        variant="outline"
                                                        className="text-[11px] capitalize"
                                                    >
                                                        {user.role ?? "user"}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </CardHeader>

                                        <CardContent className="space-y-3 pb-4 text-xs">
                                            {/* Username & Display Username */}
                                            <div className="bg-muted/40 flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2">
                                                <span className="text-muted-foreground">Username</span>
                                                <span className="font-medium">
                                                    {user.displayUsername || user.username
                                                        ? `${user.displayUsername ?? ""}${
                                                            user.username ? ` (@${user.username})` : ""
                                                        }`.trim()
                                                        : "—"}
                                                </span>
                                            </div>

                                            {/* Email Verified & 2FA Status */}
                                            <div className="flex flex-wrap items-center gap-2">
                                                {user.emailVerified ? (
                                                    <Badge
                                                        variant="secondary"
                                                        className="gap-1 text-[11px]"
                                                    >
                                                        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                                        Email Verified
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline" className="gap-1 text-[11px]">
                                                        <XCircle className="text-muted-foreground h-3 w-3" />
                                                        Unverified
                                                    </Badge>
                                                )}

                                                {user.twoFactorEnabled ? (
                                                    <Badge
                                                        variant="secondary"
                                                        className="gap-1 text-[11px]"
                                                    >
                                                        <ShieldCheck className="h-3 w-3 text-emerald-600" />
                                                        2FA Enabled
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline" className="gap-1 text-[11px]">
                                                        <ShieldOff className="text-muted-foreground h-3 w-3" />
                                                        2FA Off
                                                    </Badge>
                                                )}
                                            </div>

                                            {/* Ban Details */}
                                            {isBanned && (
                                                <div className="border-destructive/30 bg-destructive/5 space-y-1 rounded-lg border p-2.5">
                                                    <div className="text-destructive font-medium">
                                                        Ban Reason:{" "}
                                                        <span className="font-normal">
                                                            {user.banReason || "No reason provided"}
                                                        </span>
                                                    </div>
                                                    <div className="text-muted-foreground flex items-center gap-1">
                                                        <Clock className="h-3 w-3 shrink-0" />
                                                        <span>
                                                            Expires:{" "}
                                                            {user.banExpires
                                                                ? formatDate(user.banExpires)
                                                                : "Permanent"}
                                                        </span>
                                                    </div>
                                                </div>
                                            )}

                                            {/* ID & Timestamps */}
                                            <div className="text-muted-foreground space-y-1 pt-1 text-[11px]">
                                                <div className="truncate font-mono">ID: {user.id}</div>
                                                <div>Created: {formatDate(user.createdAt)}</div>
                                                <div>Updated: {formatDate(user.updatedAt)}</div>
                                            </div>
                                        </CardContent>
                                    </div>

                                    <CardFooter className="border-border/50 flex items-center justify-between gap-2 border-t pt-3.5 text-xs">
                                        <span className="text-muted-foreground truncate">
                                            {isBanned ? "Account restricted" : "Account active"}
                                        </span>

                                        {canBan &&
                                            !isEditorPreview &&
                                            (isBanned ? (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={isUnbanning}
                                                    onClick={() => void handleUnban(user.id)}
                                                    className="gap-1.5"
                                                >
                                                    {isUnbanning ? (
                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                    ) : (
                                                        <UserCheck className="h-3.5 w-3.5" />
                                                    )}
                                                    <span>Unban</span>
                                                </Button>
                                            ) : (
                                                <BanUserFormDialog
                                                    userId={user.id}
                                                    onSuccess={() => void refetch()}
                                                    trigger={
                                                        <Button
                                                            type="button"
                                                            variant="destructive"
                                                            size="sm"
                                                            className="gap-1.5"
                                                        >
                                                            <Ban className="h-3.5 w-3.5" />
                                                            <span>Ban</span>
                                                        </Button>
                                                    }
                                                />
                                            ))}
                                    </CardFooter>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Sentinel & Pagination Footer */}
            {!isLoading && users.length > 0 && (
                <div
                    ref={ref}
                    className="mt-8 flex h-16 flex-col items-center justify-center"
                >
                    {isFetchingNextPage ? (
                        <div className="border-border/60 bg-background/80 text-muted-foreground inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm shadow-sm backdrop-blur-sm">
                            <Loader2 className="text-primary h-4 w-4 animate-spin" />
                            <span>Loading more users...</span>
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