import {CreateUserForm} from "@/components/user/create-user-form";
import { auth } from "@/lib/auth";
import { roleParser } from "@/lib/helpers/role";
import {Spinner} from "@/components/ui/spinner";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default function Page() {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen py-2">
            <Suspense fallback={
                           <div className="flex items-center justify-center p-6 w-full h-full">
                              <Spinner />
                          </div>
                      }>
                <CreateUserFormLoader />
            </Suspense>
        </div>
    );
}

async function CreateUserFormLoader() {
    const sessionData = await auth.api.getSession({
        headers: await headers(),
    });

    if (!sessionData) {
        redirect("/auth/sign-in");
    }

    const permission = await auth.api.userHasPermission({
        body: {
            userId: sessionData.user.id,
            role: roleParser(sessionData.user.role),
            permissions: {
                "user": ["create"],
            },
        },
    });

    if (!permission.success) {
        redirect("/");
    }

    return <CreateUserForm />;
}