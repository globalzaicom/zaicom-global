import { Suspense } from "react";
import { notFound } from "next/navigation";
import { UserOrderForm } from "@/components/order/user-order-form";
import { MerchantOrderForm } from "@/components/order/merchant-order-form";
import { AdminOrderForm } from "@/components/order/admin-order-form";
import { HydrateClient, getQueryClient, trpc } from "@/trpc/server";
import { auth } from "@/lib/auth";
import { hasRole } from "@/lib/helpers/role";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Spinner } from "@/components/ui/spinner";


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
  if (!sessionData) return redirect("/auth/sign-in");
  const queryClient = getQueryClient();
  const service = await queryClient.query(
    trpc.public.service.getServiceBySlug.queryOptions(slug)
  );

  if (!service) notFound();
  const userId = sessionData.user.id;
  const canOrder = await auth.api.userHasPermission({
    body: {
      userId,
      permissions: { order: ["create"] },
    },
  })
  if (!canOrder.success) {
    redirect("/")
  }
  const rawSessionRole = sessionData?.user?.role;
  const isAdmin = hasRole(rawSessionRole, "admin"); // true
  const isMerchant = hasRole(rawSessionRole, "merchant"); // true
  const isUser = hasRole(rawSessionRole, "user");
  const role = isAdmin ? "admin" : isMerchant ? "merchant" : isUser ? "user" : undefined
  if (role === "admin") {
    return <AdminOrderForm serviceId={service.id} type={service.type} />
  }
  if (service.type === "QUOTATION") {
    redirect("/callbacks/add")
  }
  if (role === "merchant") {
    return <MerchantOrderForm serviceId={service.id} type={service.type} />
  }
  else {

    return <UserOrderForm serviceId={service.id} type={service.type} />;
  }
}