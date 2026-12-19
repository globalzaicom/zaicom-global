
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

async function ServicesContent() {
    const sessionData = await auth.api.getSession({
        headers: await headers(),
    })


    if (!sessionData) {
        return (
            <PublicCatalog>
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