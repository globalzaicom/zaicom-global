import type { ReactNode } from "react";
import { getQueryClient, HydrateClient, trpc } from "@/trpc/server";

// Match the first page of each infinite query so crawlers see real links
// and clients can continue searching and scrolling after hydration.
export async function PublicCatalog({
  children,
  categories = false,
  slug,
  limit = 12,
}: {
  children: ReactNode;
  categories?: boolean;
  slug?: string;
  limit?: number;
}) {
  const queryClient = getQueryClient();
  const input = { limit, direction: "forward" as const };
  if (categories) {
    await queryClient.infiniteQuery(
      trpc.public.category.filterCategories.infiniteQueryOptions(input, {
        getNextPageParam: (page) => page.nextCursor,
      }),
    );
  } else {
    await queryClient.infiniteQuery(
      trpc.public.service.filterServices.infiniteQueryOptions(
        { ...input, slug, isActive: true },
        { getNextPageParam: (page) => page.nextCursor },
      ),
    );
  }
  return <HydrateClient>{children}</HydrateClient>;
}
