import { Suspense } from "react";
import { CreateServiceForm } from "@/components/service/create-service-form";
import { HydrateClient, getQueryClient, trpc } from "@/trpc/server";
import {auth} from "@/lib/auth"
import {roleParser} from "@/lib/helpers/role";
import {redirect} from "next/navigation";
import {headers} from "next/headers";
import {Spinner} from "@/components/ui/spinner";

export default function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <HydrateClient>
      <div className="flex flex-col items-center justify-center min-h-screen py-2">
        <Suspense fallback={
                     <div className="flex items-center justify-center p-6 w-full h-full">
                      <Spinner />
                    </div>
                  }>
          <AddServiceFormLoader params={params} />
        </Suspense>
      </div>
    </HydrateClient>
  );
}

async function AddServiceFormLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await auth.api.getSession({
    headers: await headers(),
  });
  if(!user){
    return redirect("/auth/sign-in");
  }
  const permission =await auth.api.userHasPermission({
    body: {
      userId: user.session.id,
      role: roleParser(user.user.role),
      permissions: {
        "service": ["create"]
      }
    }
  })
  if(!permission.success){
    return redirect("/");
  }
  const { slug } = await params;
  const queryClient = getQueryClient();
  const category = await queryClient.query(
    trpc.public.category.getCategoryBySlug.queryOptions(slug)
  );

  return <CreateServiceForm categoryId={category?.id} />;
}