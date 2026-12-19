
import { cache, Suspense } from "react";
import { headers } from "next/headers";
import { ListService } from "@/components/service/list-service";
import { auth } from "@/lib/auth";
import { hasRole } from "@/lib/helpers/role";
import {Spinner} from "@/components/ui/spinner";

import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { pageMetadata } from "@/lib/seo";
import { PublicCatalog } from "@/components/public-catalog";

const getCategory = cache(async (slug: string) => {
  const category = await prisma.category.findUnique({
    where: { slug },
    select: { name: true, description: true },
  });
  if (!category) notFound();
  return {
    title: category.name,
    description: category.description?.trim() ||
      `Explore ${category.name} services in India. Select a service to see how Zaicom Global can help your business.`,
  };
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = await getCategory(slug);
  return pageMetadata(category.title, category.description,
    `/categories/${encodeURIComponent(slug)}/services`);
}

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

  const category = await getCategory(slug);
  if (!sessionData) {
    return (
      <PublicCatalog slug={slug}>
        <ListService {...category} slug={slug} isActive />
      </PublicCatalog>
    );
  }

  const userId = sessionData.user.id;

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

  return (
      <ListService
          {...category}
          slug={slug}
          isActive={hasRole(sessionData.user.role,"admin")?true:undefined}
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