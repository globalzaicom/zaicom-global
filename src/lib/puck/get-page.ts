
// import { Data } from "@puckeditor/core";
import { getQueryClient,trpc } from "@/trpc/server";

export const getPage = async (path: string) => {
  const queryClient = getQueryClient();


  return await queryClient.query(trpc.public.page.getPage.queryOptions(path))
  
};