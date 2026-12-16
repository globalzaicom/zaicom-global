import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Client } from "@/app/(puck)/[...puckPath]/client";
import { getPage } from "@/lib/puck/get-page";
import { Data } from "@puckeditor/core";
import {Spinner} from "@/components/ui/spinner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ puckPath: string[] }>;
}): Promise<Metadata> {
  const { puckPath = [] } = await params;
  const path = `/${puckPath.join("/")}`;
  const page = await getPage(path);
  const document = page?.document as Data|undefined

  return {
    title: document?.root?.props?.title,
  };
}

async function PuckPageContent({
  params,
}: {
  params: Promise<{ puckPath: string[] }>;
}) {
  const { puckPath = [] } = await params;
  const path = `/${puckPath.join("/")}`;
  console.log("path", path)
  const page = await getPage(path);
  const document = page?.document as Data | undefined;

  if (!page || !document) {
    notFound();
  }

  return (
  
    <Client data={document}/>
  )
}

export default function Page({
  params,
}: {
  params: Promise<{ puckPath: string[] }>;
}) {
  return (
    <Suspense fallback={
                <div className="flex items-center justify-center p-6">
                  <Spinner />
                </div>
              }>
      <PuckPageContent params={params} />
    </Suspense>
  );
}