import { auth } from "@/lib/auth";
import { hasRole } from "@/lib/helpers/role";
import { Spinner } from "@/components/ui/spinner";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Admin } from "@/components/auth/admin/admin";

async function UsersContent() {
  const sessionData = await auth.api.getSession({
    headers: await headers(),
  });

  if (!sessionData) {
    return redirect("/auth/sign-in");
  }

  const rawSessionRole = sessionData?.user?.role;
  const isAdmin = hasRole(rawSessionRole, "admin");
  const isMerchant = hasRole(rawSessionRole, "merchant");
  const isUser = hasRole(rawSessionRole, "user");
  const role = isAdmin
    ? "admin"
    : isMerchant
      ? "merchant"
      : isUser
        ? "user"
        : undefined;

  if (role !== "admin") {
    redirect("/");
  }

  return (
    <div className="mx-auto w-full max-w-6xl p-6 md:p-8">
      <Admin view="users" />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full w-full items-center justify-center p-6">
          <Spinner />
        </div>
      }
    >
      <UsersContent />
    </Suspense>
  );
}