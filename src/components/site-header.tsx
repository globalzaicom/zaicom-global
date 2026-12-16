"use client"

import { Suspense } from "react"
import { usePathname } from "next/navigation"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

function formatFullPath(pathname: string): string {
    const segments = pathname.split("/").filter(Boolean)
    if (segments.length === 0) return "Dashboard"

    return segments
        .map((segment) =>
            decodeURIComponent(segment)
                .replace(/[-_]+/g, " ")
                .replace(/\b\w/g, (char) => char.toUpperCase())
        )
        .join(" / ")
}

function HeaderTitle() {
    const pathname = usePathname()
    const fullPath = formatFullPath(pathname)

    return <h1 className="truncate text-base font-medium">{fullPath}</h1>
}

export function SiteHeader() {
    return (
        <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
            <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
                <SidebarTrigger className="-ml-1" />
                <Separator
                    orientation="vertical"
                    className="mx-2 h-4 data-vertical:self-auto"
                />
                <Suspense
                    fallback={
                        <div className="h-5 w-32 animate-pulse rounded bg-muted" />
                    }
                >
                    <HeaderTitle />
                </Suspense>
            </div>
        </header>
    )
}