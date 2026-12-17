import { Suspense } from "react";
import { OrderDetails } from "@/components/order/order";
import { auth } from "@/lib/auth";
import { hasRole } from "@/lib/helpers/role";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Spinner } from "@/components/ui/spinner";

async function OrderDetailsLoader({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const [{ orderNumber }, sessionData] = await Promise.all([
    params,
    auth.api.getSession({
      headers: await headers(),
    }),
  ]);
  if (!sessionData) return redirect("/auth/sign-in");
  const userId = sessionData.user.id;

  const canUpdateStatus = await auth.api.userHasPermission({
    body: {
      userId,
      permissions: { status: ["create"] },
    },
  })
  const isAdmin = hasRole(sessionData.user.role, "admin"); // true
  const isMerchant = hasRole(sessionData.user.role, "merchant"); // true
  const isUser = hasRole(sessionData.user.role, "user");
  const role = isAdmin ? "admin" : isMerchant ? "merchant" : isUser ? "user" : undefined
  return <OrderDetails orderNumber={orderNumber} canUpdateStatus={canUpdateStatus.success} userId={sessionData.user.id} role={role} />;
}

export default function Page({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center p-6 w-full h-full">
        <Spinner />
      </div>
    }>
      <OrderDetailsLoader params={params} />
    </Suspense>
  );
}