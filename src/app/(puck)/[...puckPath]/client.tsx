"use client";

import type { Data } from "@puckeditor/core";
import { Render } from "@puckeditor/core";
import config from "@/components/puck/puck-config";

export function Client({ data }: { data: Data }) {
  console.log("data",data);
  return <Render config={config} data={data} />;
}
