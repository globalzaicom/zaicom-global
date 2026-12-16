import { Suspense } from "react"
import { viewPaths } from "@better-auth-ui/core"
import { organizationPlugin } from "@better-auth-ui/core/plugins/organization"
import { ensureSessionServer } from "@better-auth-ui/core/server"
import { dehydrate, HydrationBoundary } from "@tanstack/react-query"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"

import { Settings } from "@/components/auth/settings/settings"
import { auth } from "@/lib/auth"
import { getQueryClient } from "@/trpc/query-client"
import {Spinner} from "@/components/ui/spinner";

const validSettingsPaths = new Set([
  ...Object.values({ ...viewPaths.settings }),
  ...Object.values(organizationPlugin().viewPaths.settings),
])

async function AuthedSettings({
                                params,
                              }: {
  params: Promise<{ path: string }>
}) {
  const { path } = await params

  if (!validSettingsPaths.has(path)) {
    notFound()
  }

  const requestHeaders = await headers()
  const queryClient = getQueryClient()

  const session = await ensureSessionServer(queryClient, auth, {
    headers: requestHeaders,
  })

  if (!session) {
    redirect(
        `/auth/sign-in?redirectTo=${encodeURIComponent(`/settings/${path}`)}`
    )
  }

  return (
      <HydrationBoundary state={dehydrate(queryClient)}>
        <div className="w-full max-w-3xl mx-auto p-4 md:p-6">
          <Settings path={path} />
        </div>
      </HydrationBoundary>
  )
}

export default function SettingsPage({
                                       params,
                                     }: {
  params: Promise<{ path: string }>
}) {
  return (
      <Suspense
          fallback={
            <div className="flex items-center justify-center p-6 w-full h-full">
              <Spinner />
            </div>
          }
      >
        <AuthedSettings params={params} />
      </Suspense>
  )
}