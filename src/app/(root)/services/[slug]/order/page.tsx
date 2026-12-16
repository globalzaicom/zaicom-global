import { Suspense } from "react";
import { notFound } from "next/navigation";
import { UserOrderForm } from "@/components/order/user-order-form";
import { MerchantOrderForm } from "@/components/order/merchant-order-form";
import { HydrateClient, getQueryClient, trpc } from "@/trpc/server";
import { auth } from "@/lib/auth";
import { roleParser } from "@/lib/helpers/role";
import { headers } from "next/headers";
import {redirect} from "next/navigation";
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
          <OrderFormLoader params={params} />
        </Suspense>
      </div>
    </HydrateClient>
  );
}

async function OrderFormLoader({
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
  const queryClient = getQueryClient();
  const service = await queryClient.query(
    trpc.public.service.getServiceBySlug.queryOptions(slug)
  );

  if (!service) notFound();
  const userId = sessionData.user.id;
  const role = roleParser(sessionData.user.role);
  const canOrder  = await auth.api.userHasPermission({
    body: {
      userId,
      role,
      permissions: { order: ["create"] },
    },
  })
  if(!canOrder.success){
    redirect("/")
  }
  if(role ==="admin" || role ==="merchant"){
    return <MerchantOrderForm serviceId={service.id}/>
  }

  return <UserOrderForm serviceId={service.id} />;
}