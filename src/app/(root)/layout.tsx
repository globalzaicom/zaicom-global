import { ReactNode, Suspense } from "react"
import { headers } from "next/headers"
import { SidebarLayout } from "@/components/layout/sidebar-layout"
import { roleParser } from "@/lib/helpers/role"
import { auth } from "@/lib/auth"

async function RoleSidebarLayout({ children }: { children: ReactNode }) {
    const sessionData = await auth.api.getSession({
        headers: await headers(),
    })
    const role = roleParser(sessionData?.user.role)

    return <SidebarLayout role={role}>{children}</SidebarLayout>
}

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <Suspense fallback={<SidebarLayout>{children}</SidebarLayout>}>
            <RoleSidebarLayout>{children}</RoleSidebarLayout>
        </Suspense>
    )
}