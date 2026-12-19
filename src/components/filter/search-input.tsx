"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useDebounceCallback } from "usehooks-ts";

export interface SearchInputProps extends Omit<
  React.ComponentProps<typeof Input>,
  "type"
> {
  onClear?: () => void;
  onSearch?: (value: string) => void;
  onDebouncedChange?: (value: string) => void;
  debounceMs?: number;
  submitLabel?: string;
}

export function SearchInput({
  className,
  value,
  defaultValue,
  onChange,
  onSearch,
  onDebouncedChange,
  debounceMs = 300,
  placeholder = "Search...",
  ...props
}: SearchInputProps) {
  const [internalValue, setInternalValue] = useState(
    String(defaultValue ?? ""),
  );
  const isControlled = value !== undefined;
  const currentValue = isControlled ? String(value ?? "") : internalValue;

  const debouncedSearch = useDebounceCallback((nextValue: string) => {
    onDebouncedChange?.(nextValue);
    onSearch?.(nextValue);
  }, debounceMs);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = e.target.value;
    if (!isControlled) {
      setInternalValue(nextValue);
    }
    onChange?.(e);
    debouncedSearch(nextValue);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    debouncedSearch.cancel();
    onSearch?.(currentValue);
  };

  return (
    <form onSubmit={handleSubmit} role="search" className="relative w-full">
      <Search
        aria-hidden
        className="pointer-events-none absolute left-4 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        value={currentValue}
        onChange={handleChange}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(
          "h-12 rounded-xl bg-background pl-11 shadow-xs",
          className,
        )}
        {...props}
      />
    </form>
  );
}
