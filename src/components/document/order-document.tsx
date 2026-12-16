"use client";

import { useState } from "react";
import type { OrderRouterOutputs } from "@/server/api/routers/protected/order";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  FileImage,
  FileSpreadsheet,
  File,
  Download,
  ExternalLink,
  FolderOpen,
  Loader2,
} from "lucide-react";

interface OrderDocumentProps {
  documents: OrderRouterOutputs["getOrderTotalDetailsByOrderNumber"]["documents"];
}

function getFileUrl(key?: string | null): string | null {
  const baseUrl = process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim().replace(
      /\/+$/,
      ""
  );
  const cleanKey = key?.trim().replace(/^\/+/, "");
  if (!baseUrl || !cleanKey) return null;
  return `${baseUrl}/${cleanKey}`;
}

function formatBytes(bytes?: number | bigint | null, decimals = 1): string {
  const numericBytes =
      typeof bytes === "bigint" ? Number(bytes) : Number(bytes ?? 0);
  if (!Number.isFinite(numericBytes) || numericBytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(
      Math.floor(Math.log(numericBytes) / Math.log(k)),
      sizes.length - 1
  );
  return `${parseFloat((numericBytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

function formatDocumentType(type?: string | null): string {
  if (!type) return "Document";
  return type
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatDate(dateInput?: Date | string | null): string {
  if (!dateInput) return "";
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(date);
}

function getFileIcon(mimeType?: string | null) {
  const normalized = (mimeType ?? "").toLowerCase();
  if (normalized.startsWith("image/")) {
    return <FileImage className="h-5 w-5 text-blue-500" />;
  }
  if (
      normalized.includes("spreadsheet") ||
      normalized.includes("excel") ||
      normalized === "text/csv"
  ) {
    return <FileSpreadsheet className="h-5 w-5 text-emerald-500" />;
  }
  if (normalized === "application/pdf" || normalized.startsWith("text/")) {
    return <FileText className="h-5 w-5 text-rose-500" />;
  }
  return <File className="h-5 w-5 text-muted-foreground" />;
}

export function OrderDocuments({ documents }: OrderDocumentProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const safeDocuments = Array.isArray(documents) ? documents : [];

  const handleDownload = async (
      docId: string,
      fileUrl: string | null,
      fileName: string
  ) => {
    if (!fileUrl) return;

    try {
      setDownloadingId(docId);
      const response = await fetch(fileUrl);
      if (!response.ok) throw new Error("Failed to fetch file");

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(fileUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
      <Card className="border-border/70 w-full min-w-0 overflow-hidden shadow-sm">
        <CardHeader className="bg-muted/25 border-b pb-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <CardTitle className="text-base font-semibold">
                Order Documents
              </CardTitle>
              <CardDescription className="text-xs">
                View and download files attached to this order
              </CardDescription>
            </div>
            <Badge variant="secondary" className="shrink-0 font-medium tabular-nums">
              {safeDocuments.length}{" "}
              {safeDocuments.length === 1 ? "File" : "Files"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="w-full min-w-0 pt-5">
          {safeDocuments.length === 0 ? (
              <div className="border-border/70 bg-muted/15 flex w-full flex-col items-center justify-center rounded-xl border border-dashed py-10 text-center">
                <div className="bg-muted mb-3 rounded-full p-3">
                  <FolderOpen className="text-muted-foreground h-6 w-6" />
                </div>
                <p className="text-foreground text-sm font-medium">
                  No documents available
                </p>
                <p className="text-muted-foreground mt-1 max-w-xs text-xs">
                  Documents uploaded or generated for this order will appear here.
                </p>
              </div>
          ) : (
              <div className="divide-border/70 w-full min-w-0 divide-y rounded-xl border">
                {safeDocuments.map((item) => {
                  const doc = item.document;
                  const fileUrl = getFileUrl(doc?.key);
                  const isDownloading = downloadingId === doc.id;
                  const formattedDate = formatDate(doc?.createdAt);
                  const displayName = doc?.name?.trim() || doc?.fileName || "Document";
                  const downloadFileName = doc?.fileName || displayName;

                  return (
                      <div
                          key={item.id}
                          className="group hover:bg-muted/35 flex w-full min-w-0 flex-col justify-between gap-3.5 p-4 transition-colors sm:flex-row sm:items-center"
                      >
                        {/* Left: Icon + Metadata */}
                        <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
                          <div className="bg-background border-border/70 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-2xs transition-transform duration-150 group-hover:scale-[1.02]">
                            {getFileIcon(doc?.mimeType)}
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p
                                  className="text-foreground truncate text-sm font-medium"
                                  title={displayName}
                              >
                                {displayName}
                              </p>
                              <Badge
                                  variant="outline"
                                  className="shrink-0 text-[11px] font-normal"
                              >
                                {formatDocumentType(item.type)}
                              </Badge>
                            </div>

                            <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span
                            className="max-w-[200px] truncate font-mono text-[11px]"
                            title={downloadFileName}
                        >
                          {downloadFileName}
                        </span>
                              <span>•</span>
                              <span className="shrink-0 tabular-nums">
                          {formatBytes(doc?.sizeBytes)}
                        </span>
                              {formattedDate && (
                                  <>
                                    <span>•</span>
                                    <span className="shrink-0">{formattedDate}</span>
                                  </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Actions */}
                        <div className="no-print flex shrink-0 items-center gap-2 self-end sm:self-center">
                          {fileUrl ? (
                              <Button
                                  variant="ghost"
                                  size="icon"
                                  nativeButton={false}
                                  className="text-muted-foreground hover:text-foreground h-8 w-8"
                                  title="Open in new tab"
                                  render={
                                    <a
                                        href={fileUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    />
                                  }
                              >
                                <ExternalLink className="h-4 w-4" />
                                <span className="sr-only">Preview {displayName}</span>
                              </Button>
                          ) : (
                              <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  disabled
                                  className="h-8 w-8"
                                  title="File link unavailable"
                              >
                                <ExternalLink className="h-4 w-4" />
                                <span className="sr-only">Preview {displayName}</span>
                              </Button>
                          )}

                          <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1.5"
                              disabled={isDownloading || !fileUrl}
                              onClick={() =>
                                  void handleDownload(doc.id, fileUrl, downloadFileName)
                              }
                          >
                            {isDownloading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                                <Download className="h-3.5 w-3.5" />
                            )}
                            <span>{isDownloading ? "Saving..." : "Download"}</span>
                          </Button>
                        </div>
                      </div>
                  );
                })}
              </div>
          )}
        </CardContent>
      </Card>
  );
}