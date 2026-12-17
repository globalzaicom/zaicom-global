"use client";

import { useEffect, useMemo, useState } from "react";
import { useTRPC } from "@/trpc/client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useDebounceCallback } from "usehooks-ts";
import { useInView } from "react-intersection-observer";
import { Check, ChevronsUpDown, Search, UserX, X } from "lucide-react";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { UserItem } from "@/components/combobox/item/user-item";
import { roleStringParser } from "@/lib/helpers/role";
import { RoleEnum } from "@/lib/types/user";
import { cn } from "@/lib/utils";

interface UserComboboxProps {
  value: string;
  onChange: (value: string) => void;
  role?: RoleEnum;
  placeholder?: string;
  className?: string;
}

export function UserCombobox({
  value,
  onChange,
  role,
  placeholder = "Select a shop manager...",
  className,
}: UserComboboxProps) {
  const trpc = useTRPC();
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [selectedUserCache, setSelectedUserCache] = useState<{
    id: string;
    name: string;
    email: string;
  } | null>(null);

  const debounceSearch = useDebounceCallback(setDebouncedSearchTerm, 300);
  const { ref, inView } = useInView();

  const infinite = trpc.adminMerchant.user.filterUsers.infiniteQueryOptions(
    {
      limit: 10,
      direction: "forward",
      search: debouncedSearchTerm.trim() === "" ? undefined : debouncedSearchTerm,
      role,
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
    () => data?.pages.flatMap((p) => p.users) ?? [],
    [data]
  );

  const formattedItems = useMemo(
    () =>
      items.map((item) => ({
        id: item.id,
        label: item,
      })),
    [items]
  );

  const selectedUser = useMemo(() => {
    if (!value) return null;
    const found = items.find((u) => u.id === value);
    if (found) return found;
    if (selectedUserCache?.id === value) return selectedUserCache;
    return null;
  }, [value, items, selectedUserCache]);

  // Keep input synced with selected user when closed
  useEffect(() => {
    if (!open) {
      setSearchTerm(selectedUser ? selectedUser.name : "");
    }
  }, [open, selectedUser]);

  useEffect(() => {
    if (!open) return;
    debounceSearch(searchTerm);
  }, [debounceSearch, open, searchTerm]);

  useEffect(() => {
    if (inView && open && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [inView, open, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    debounceSearch.cancel();

    if (isOpen) {
      // Clear search filter when re-opening so all users can be browsed/searched
      setSearchTerm("");
      setDebouncedSearchTerm("");
    } else {
      setSearchTerm(selectedUser ? selectedUser.name : "");
      setDebouncedSearchTerm("");
    }
  };

  const handleSelect = (selectedId: string | null) => {
    debounceSearch.cancel();

    const nextId = selectedId ?? "";
    onChange(nextId);

    const matchedUser = items.find((u) => u.id === nextId);
    if (matchedUser) {
      setSelectedUserCache({
        id: matchedUser.id,
        name: matchedUser.name,
        email: matchedUser.email,
      });
      setSearchTerm(matchedUser.name);
      setDebouncedSearchTerm("");
      setOpen(false);
    } else {
      setSelectedUserCache(null);
      setSearchTerm("");
      setDebouncedSearchTerm("");
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    debounceSearch.cancel();
    onChange("");
    setSelectedUserCache(null);
    setSearchTerm("");
    setDebouncedSearchTerm("");
  };

  return (
    <Combobox
      items={formattedItems}
      value={value}
      onValueChange={handleSelect}
      open={open}
      onOpenChange={handleOpenChange}
    >
      <div className={cn("relative flex w-full items-center", className)}>
        <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <ComboboxInput
          placeholder={selectedUser && !open ? selectedUser.name : placeholder}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (!open) setOpen(true);
          }}
          className="h-10 w-full max-w-none pl-9 pr-14 text-sm shadow-xs transition-colors focus-visible:ring-2 [&>input]:w-full [&_[data-slot=input-group]]:w-full"
        />

        <div className="absolute right-2.5 top-1/2 z-10 flex -translate-y-1/2 items-center gap-1">
          {value && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear selection"
              className="rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground opacity-50" />
        </div>
      </div>

      <ComboboxContent className="w-[var(--anchor-width,var(--radix-popover-trigger-width,100%))] min-w-[320px] overflow-hidden rounded-lg border bg-popover p-1 shadow-lg">
        <ComboboxList className="max-h-[300px] overflow-y-auto overscroll-contain p-1">
          {isLoading ? (
            <div className="space-y-2 p-2">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-3 w-40" />
                  </div>
                </div>
              ))}
            </div>
          ) : formattedItems.length === 0 ? (
            <ComboboxEmpty className="flex flex-col items-center justify-center py-8 text-center">
              <div className="mb-2 rounded-full bg-muted p-2.5">
                <UserX className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">
                No users found
              </p>
              <p className="text-xs text-muted-foreground">
                Try adjusting your search term.
              </p>
            </ComboboxEmpty>
          ) : (
            <>
              {formattedItems.map((item) => {
                const isSelected = value === item.id;
                return (
                  <ComboboxItem
                    key={item.id}
                    value={item.id}
                    className={cn(
                      "cursor-pointer rounded-md px-2.5 py-1.5 transition-colors",
                      isSelected && "bg-accent/70"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <UserItem
                          name={item.label.name}
                          username={item.label.username || undefined}
                          email={item.label.email}
                          role={roleStringParser(item.label.role)}
                          image={item.label.image || undefined}
                        />
                      </div>
                      <Check
                        className={cn(
                          "h-4 w-4 shrink-0 text-primary transition-opacity",
                          isSelected ? "opacity-100" : "opacity-0"
                        )}
                      />
                    </div>
                  </ComboboxItem>
                );
              })}

              <div ref={ref} className="py-2 text-center">
                {isFetchingNextPage ? (
                  <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                    <Spinner className="h-3.5 w-3.5" />
                    <span>Loading more...</span>
                  </div>
                ) : hasNextPage ? (
                  <span className="text-xs text-muted-foreground">
                    Scroll for more
                  </span>
                ) : null}
              </div>
            </>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}