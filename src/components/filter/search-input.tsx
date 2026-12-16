"use client"

import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useState } from "react"
import { useDebounceCallback } from "usehooks-ts"

export interface SearchInputProps
  extends Omit<React.ComponentProps<typeof Input>, "type"> {
  onClear?: () => void
  onSearch?: (value: string) => void
  onDebouncedChange?: (value: string) => void
  debounceMs?: number
  submitLabel?: string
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
    String(defaultValue ?? "")
  )
  const isControlled = value !== undefined
  const currentValue = isControlled ? String(value ?? "") : internalValue

  const debouncedSearch = useDebounceCallback((nextValue: string) => {
    onDebouncedChange?.(nextValue)
    onSearch?.(nextValue)
  }, debounceMs)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = e.target.value
    if (!isControlled) {
      setInternalValue(nextValue)
    }
    onChange?.(e)
    debouncedSearch(nextValue)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    debouncedSearch.cancel()
    onSearch?.(currentValue)
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Search</CardTitle>
        <CardDescription>
          Type a keyword to filter results automatically.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={currentValue}
              onChange={handleChange}
              placeholder={placeholder}
              className={cn("pl-9", className)}
              {...props}
            />
          </div>
        </form>
      </CardContent>

      <CardFooter className="text-xs text-muted-foreground">
        {currentValue
          ? `Query: "${currentValue}"`
          : "No active search query"}
      </CardFooter>
    </Card>
  )
}