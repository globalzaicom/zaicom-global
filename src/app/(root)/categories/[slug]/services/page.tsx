
import { Suspense } from "react";
import { headers } from "next/headers";
import { ListService } from "@/components/service/list-service";
import { auth } from "@/lib/auth";
import { roleParser } from "@/lib/helpers/role";
import {Spinner} from "@/components/ui/spinner";

async function ServicesContent({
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
    return (
        <ListService
            slug={slug}
            isActive={true}
            canCreate={false}
            canUpdate={false}
        />
    );
  }

  const userId = sessionData.user.id;
  const role = roleParser(sessionData.user.role);

  const [canCreatePermission, canUpdatePermission] = await Promise.all([
    auth.api.userHasPermission({
      body: {
        userId,
        role,
        permissions: { service: ["create"] },
      },
    }),
    auth.api.userHasPermission({
      body: {
        userId,
        role,
        permissions: { service: ["update"] },
      },
    }),
  ]);

  return (
      <ListService
          slug={slug}
          isActive={role === "admin" ? undefined : true}
          canCreate={canCreatePermission.success}
          canUpdate={canUpdatePermission.success}
      />
  );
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
        <ServicesContent params={params} />
      </Suspense>
  );
}