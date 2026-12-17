import { ReactNode, Suspense } from "react"
import { headers } from "next/headers"
import { SidebarLayout } from "@/components/layout/sidebar-layout"
import { hasRole } from "@/lib/helpers/role"
import { auth } from "@/lib/auth"

async function RoleSidebarLayout({ children }: { children: ReactNode }) {
    const sessionData = await auth.api.getSession({
        headers: await headers(),
    })
    const rawSessionRole = sessionData?.user?.role;
    const isAdmin = hasRole(rawSessionRole, "admin"); // true
    const isMerchant = hasRole(rawSessionRole, "merchant"); // true
    const isUser = hasRole(rawSessionRole, "user");
    const role = isAdmin ? "admin" : isMerchant ? "merchant" : isUser ? "user" : undefined

    return <SidebarLayout role={role}>{children}</SidebarLayout>
}

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <Suspense fallback={<SidebarLayout>{children}</SidebarLayout>}>
            <RoleSidebarLayout>{children}</RoleSidebarLayout>
        </Suspense>
    )
}