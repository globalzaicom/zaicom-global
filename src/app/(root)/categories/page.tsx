import { Suspense } from "react";
import { headers } from "next/headers";
import { ListCategory } from "@/components/category/list-category";
import { auth } from "@/lib/auth";
import {Spinner} from "@/components/ui/spinner";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Business Service Categories",

  description:
    "Explore business registration, taxation, accounting and compliance service categories in India.",

  alternates: {
    canonical: "/categories",
  },
};

async function CategoriesContent() {
  const sessionData = await auth.api.getSession({
    headers: await headers(),
  });

  if (!sessionData) {
    return <ListCategory canCreate={false} canUpdate={false} canDelete={false} />;
  }

  const userId = sessionData.user.id;

  const [canCreatePermission, canUpdatePermission, canDeletePermission] =
      await Promise.all([
        auth.api.userHasPermission({
          body: {
            userId,
            permissions: { category: ["create"] },
          },
        }),
        auth.api.userHasPermission({
          body: {
            userId,
            permissions: { category: ["update"] },
          },
        }),
        auth.api.userHasPermission({
          body: {
            userId,
            permissions: { category: ["delete"] },
          },
        }),
      ]);

      console.log("canCreate",canCreatePermission.success);
      console.log("canUpdate",canUpdatePermission.success);
      console.log("canDelete",canDeletePermission.success);


  return (
      <ListCategory
          canCreate={canCreatePermission.success}
          canUpdate={canUpdatePermission.success}
          canDelete={canDeletePermission.success}
      />
  );
}

export default function Page() {
  return (
      <Suspense fallback={
                    <div className="flex items-center justify-center p-6 w-full h-full">
                        <Spinner />
                    </div>
                }>
        <CategoriesContent />
      </Suspense>
  );
}