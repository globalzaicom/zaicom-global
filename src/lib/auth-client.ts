import { createAuthClient } from "better-auth/react";
import { twoFactorClient,usernameClient,magicLinkClient,emailOTPClient,adminClient,multiSessionClient,lastLoginMethodClient } from "better-auth/client/plugins";
import { admin, merchant, user, ac } from "@/lib/permissions/admin-permission";
export const authClient = createAuthClient({
    baseURL: process.env.BETTER_AUTH_URL,
    plugins: [
        twoFactorClient(),
        usernameClient(),
        magicLinkClient(),
        emailOTPClient(),
        adminClient({
            roles: {
                admin,
                merchant,
                user,
            },
            ac,
        }),
        multiSessionClient(),
        lastLoginMethodClient()
    ]
});