import Link from "next/link";
import { prisma } from "@/lib/prisma";

import { Suspense } from "react";
import { headers } from "next/headers";
import { ListService } from "@/components/service/list-service";
import { auth } from "@/lib/auth";
import { hasRole } from "@/lib/helpers/role";
import { Spinner } from "@/components/ui/spinner"
import { PublicCatalog } from "@/components/public-catalog";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "Business Registration and Tax Services",
  "Explore GST registration, company registration, ITR filing and compliance services across India.",
  "/services",
);

// Keep deep results reachable without scrolling or executing client code.
async function ServiceIndex() {
    const services = await prisma.service.findMany({
        where: { isActive: true },
        select: { name: true, slug: true },
        orderBy: { name: "asc" },
    });
    if (services.length <= 12) return null;
    return (
        <details className="mx-auto w-full max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
            <summary className="cursor-pointer text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                All services A–Z ({services.length})
            </summary>
            <ul className="mt-4 columns-1 gap-6 text-sm sm:columns-2 lg:columns-3">
                {services.map(service => (
                    <li key={service.slug} className="break-inside-avoid py-1.5">
                        <Link href={`/services/${encodeURIComponent(service.slug)}`} prefetch={false} className="hover:underline">
                            {service.name}
                        </Link>
                    </li>
                ))}
            </ul>
        </details>
    );
}

async function ServicesContent() {
    const sessionData = await auth.api.getSession({
        headers: await headers(),
    })


    if (!sessionData) {
        return (
            <PublicCatalog>
                <ServiceIndex />
                <ListService title="Business Registration and Tax Services" isActive />
            </PublicCatalog>
        );
    }

    const userId = sessionData.user.id;
    const rawSessionRole = sessionData?.user?.role;

    const [canCreatePermission, canUpdatePermission] = await Promise.all([
        auth.api.userHasPermission({
            body: {
                userId,
                permissions: { service: ["create"] },
            },
        }),
        auth.api.userHasPermission({
            body: {
                userId,
                permissions: { service: ["update"] },
            },
        }),
    ]);

    const isAdmin = hasRole(rawSessionRole, "admin"); // true
    const isMerchant = hasRole(rawSessionRole, "merchant"); // true
    const isUser = hasRole(rawSessionRole, "user");
    const role = isAdmin ? "admin" : isMerchant ? "merchant" : isUser ? "user" : undefined
    return (
        <ListService
            isActive={role === "admin" ? undefined : true}
            canCreate={canCreatePermission.success}
            canUpdate={canUpdatePermission.success}
        />
    );
}

export default function Page() {
    return (
        <Suspense fallback={
            <div className="flex items-center justify-center p-6 w-full h-full">
                <Spinner />
            </div>
        } >
            <ServicesContent />
        </Suspense>
    );
}
