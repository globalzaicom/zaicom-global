"use client"

import { QueryClientProvider } from "@tanstack/react-query"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import type { ReactNode } from "react"
import { magicLinkPlugin } from "@/lib/auth/magic-link-plugin"
import { multiSessionPlugin } from "@/lib/auth/multi-session-plugin"
import { twoFactorPlugin } from "@/lib/auth/two-factor-plugin"
import { themePlugin } from "@/lib/auth/theme-plugin"
import { usernamePlugin } from "@/lib/auth/username-plugin"
import { authClient } from "@/lib/auth-client"
import { getQueryClient } from "@/trpc/query-client"
import { AuthProvider } from "@/components/auth/auth-provider"
import { Toaster } from "@/components/ui/sonner"
import { emailOtpPlugin } from "@/lib/auth/email-otp-plugin"
import { adminPlugin } from "@/lib/auth/admin-plugin"
import { lastLoginMethodPlugin } from "@/lib/auth/last-login-method-plugin"



export function AuthProviders({ children }: { children: ReactNode }) {
  const router = useRouter()
  const queryClient = getQueryClient()

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        authClient={authClient}
        redirectTo="/settings/account"
        socialProviders={["google"]}
        emailAndPassword={{ requireEmailVerification: true }}
        navigate={({ to, replace }) => {
          if (replace) {
            router.replace(to)
          } else {
            router.push(to)
          }
        }}
        plugins={[
          twoFactorPlugin(),
          usernamePlugin(),
          magicLinkPlugin(),
          themePlugin({ useTheme }),
          multiSessionPlugin(),
          emailOtpPlugin({
            emailVerification: true,
            passwordReset: true,
            changeEmail: true
          }),
          adminPlugin({
            allowMultipleRoles: false,
            defaultRole: "user",
            impersonationRedirectTo: "/settings/account",
            pageSize: 25,
            roles: ["admin", "user", "merchant"]
          }),
          lastLoginMethodPlugin()
        ]}
        Link={Link}
      >
        {children}

        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  )
}