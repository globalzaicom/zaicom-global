"use client";

import type { Data } from "@puckeditor/core";
import { Puck } from "@puckeditor/core";
import config from "@/components/puck/puck-config";
import { useTRPC } from "@/trpc/client";
import { useMutation } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast"

export function Client({ path, data }: { path: string; data: Data }) {
  const trpc = useTRPC();
  const createPageMutation = useMutation(trpc.admin.page.createPage.mutationOptions())

 const handlePublish = async(data:Data)=>{
    await toast.promise(createPageMutation.mutateAsync({
      path:path,
      document:data
    }),
    {
        loading: "Creating page...",
        success: "page created successfully!",
        error: (err) => `Error creating page: ${err.message}`,
      }
  )
 }
  return (
    <Puck
      config={config}
      data={data}
      onPublish={handlePublish}
    />
  );
}
