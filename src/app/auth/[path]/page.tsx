import { Suspense } from "react"
import { viewPaths } from "@better-auth-ui/core"
import { magicLinkPlugin } from "@better-auth-ui/core/plugins/magic-link"
import { emailOtpPlugin } from "@/lib/auth/email-otp-plugin"
import { twoFactorPlugin } from "@/lib/auth/two-factor-plugin"
import { notFound } from "next/navigation"

import { Auth } from "@/components/auth/auth"

const validAuthPaths = new Set([
  ...Object.values({ ...viewPaths.auth }),
  ...Object.values(magicLinkPlugin().viewPaths.auth),
  ...Object.values(emailOtpPlugin().viewPaths.auth ),
   ...Object.values(twoFactorPlugin().viewPaths.auth )

])

async function AuthContent({
  params
}: {
  params: Promise<{ path: string }>
}) {
  const { path } = await params

  if (!validAuthPaths.has(path)) {
    notFound()
  }

  return <Auth path={path} />
}

export default function AuthPage({
  params
}: {
  params: Promise<{ path: string }>
}) {
  return (
    <div className="flex justify-center my-auto p-4 md:p-6">
      <Suspense fallback={null}>
        <AuthContent params={params} />
      </Suspense>
    </div>
  )
}