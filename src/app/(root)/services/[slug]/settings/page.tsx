import { Suspense } from "react";
import { Service } from "@/components/service/service";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {redirect} from "next/navigation";
import {Spinner} from "@/components/ui/spinner";

async function ServiceLoader({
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
    if(!sessionData) return redirect("/auth/sign-in");
    const userId = sessionData.user.id;
    const [canUpdate,canDelete,canCreateDocument,canDeleteDocument] = await Promise.all([
        auth.api.userHasPermission({
            body: {
                userId,
               
                permissions: { service: ["update"] },
            },
        }),
        auth.api.userHasPermission({
            body: {
                userId,
               
                permissions: { service: ["delete"] },
            },
        }),
        auth.api.userHasPermission({
            body: {
                userId,
              
                permissions: { documentRequirement: ["create"] },
            },
        }),
        auth.api.userHasPermission({
            body: {
                userId,
              
                permissions: { documentRequirement: ["delete"] },
            },
        })
    ])
    return <Service slug={slug} canUpdate={canUpdate.success} canDelete={canDelete.success} canManageDocuments={canCreateDocument.success} canDeleteDocuments={canDeleteDocument.success} />;
}

export default function Page({
                                 params,
                             }: {
    params: Promise<{ slug: string }>;
}) {
    return (
        <Suspense fallback={
                      <div className="flex items-center justify-center p-6 w-full h-full">
                          <Spinner />
                      </div>
                  }>
            <ServiceLoader params={params} />
        </Suspense>
    );
}