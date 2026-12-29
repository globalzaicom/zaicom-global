import { ServiceLandingPage } from "@/components/landing/service-landing-page";
import { auth } from "@/lib/auth";
import { hasRole } from "@/lib/helpers/role";
import { headers } from "next/headers";
import { Spinner } from "@/components/ui/spinner";
import { Suspense } from "react";

async function ServiceDetails({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const [{ slug }, sessionData] = await Promise.all([
        params,
        auth.api.getSession({
            headers: await headers(),
        }),
    ]);

    if (!sessionData) {
        return <ServiceLandingPage slug={slug} />
    }

    const isAdmin = hasRole(sessionData.user.role, "admin"); // true
    const isMerchant = hasRole(sessionData.user.role, "merchant"); // true
    const isUser = hasRole(sessionData.user.role, "user");
    const role = isAdmin ? "admin" : isMerchant ? "merchant" : isUser ? "user" : undefined
    return <ServiceLandingPage slug={slug} role={role} />;
}

export default function Page({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-64 w-full items-center justify-center p-6">
                    <Spinner />
                </div>
            }
        >
            <ServiceDetails params={params} />
        </Suspense>
    );
}

