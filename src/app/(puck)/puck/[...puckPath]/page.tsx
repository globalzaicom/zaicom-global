import "@puckeditor/core/puck.css";
import type { Data } from "@puckeditor/core";
import { Metadata} from "next";
import { Suspense } from "react";
import { Client } from "@/app/(puck)/puck/[...puckPath]/client";
import { getPage } from "@/lib/puck/get-page";
import {auth} from "@/lib/auth"
import {roleParser} from "@/lib/helpers/role";
import {redirect} from "next/navigation";
import {headers} from "next/headers";
import {Spinner} from "@/components/ui/spinner";

const EMPTY_PAGE_DATA: Data = {
  content: [],
  root: {
    props: {
      title: "",
    },
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ puckPath: string[] }>;
}): Promise<Metadata> {
  const { puckPath = [] } = await params;
  const path = `/${puckPath.join("/")}`;

  return {
    title: "Puck: " + path,
  };
}

async function PuckEditorLoader({
  params,
}: {
  params: Promise<{ puckPath: string[] }>;
}) {
  const user = await auth.api.getSession({
    headers: await headers(),
  });
  if(!user){
    return redirect("/auth/sign-in");
  }
  const permission =await auth.api.userHasPermission({
    body: {
      userId: user.session.id,
      role: roleParser(user.user.role),
      permissions: {
        "page": ["create"]
      }
    }
  })
  if(!permission.success){
    return redirect("/");
  }
  const { puckPath = [] } = await params;
  const path = `/${puckPath.join("/")}`;
  const page = await getPage(path);
  const document = page?.document as Data | undefined;

  return <Client path={path} data={document || EMPTY_PAGE_DATA} />;
}

export default function Page({
  params,
}: {
  params: Promise<{ puckPath: string[] }>;
}) {
  return (
    <Suspense fallback={
                <div className="flex items-center justify-center p-6 w-full h-full">
                  <Spinner />
                </div>
              }>
      <PuckEditorLoader params={params} />
    </Suspense>
  );
}