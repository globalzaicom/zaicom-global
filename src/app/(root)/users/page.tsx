import {ListUsers} from "@/components/user/list-user";
import { auth } from "@/lib/auth";
import { roleParser } from "@/lib/helpers/role";
import {Spinner} from "@/components/ui/spinner";
import { Suspense } from "react";
import { headers } from "next/headers";
import {redirect} from "next/navigation";

async function UsersContent() {
    const sessionData = await auth.api.getSession({
        headers: await headers(),
    });

    if (!sessionData) {
        return redirect("/auth/sign-in");
    }

    const userId = sessionData.user.id;
    const role = roleParser(sessionData.user.role);

    const [canBan,canCreate,canList] = await Promise.all([
        auth.api.userHasPermission({
        body: {
            userId,
            role,
            permissions: { user: ["ban"] },
        },
    }),
        auth.api.userHasPermission({
            body: {
                userId,
                role,
                permissions: { user: ["create"] },
            },
        }),
        auth.api.userHasPermission({
            body: {
                userId,
                role,
                permissions: { user: ["list"] },
            },
        }),

    ])
    if(!canList.success){
        redirect("/")
    }
    return <ListUsers canBan={canBan.success} canCreate={canCreate.success}/>

}

export default function Page() {
    return (
        <Suspense fallback={
                      <div className="flex items-center justify-center p-6 w-full h-full">
                          <Spinner />
                      </div>
                  }>
            <UsersContent />
        </Suspense>
    );
}