"use client";

import * as React from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { CreateStatusSchema, createStatusSchema } from "@/lib/types/status";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileUpload } from "@/components/file-upload";

interface CreateStatusProps {
  orderId: string;
  onSuccess?: () => void;
}

const STATUS_OPTIONS: CreateStatusSchema["status"][] = [
  "PLACED",
  "PAID",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

type UploadedFileItem = {
  id: string;
  name: string;
  type: string;
  size: number;
  status: string;
  file: File;
  result?: {
    key?: string;
    url?: string;
  } | null;
};

function mapUploadItemToDocument(
  item: UploadedFileItem,
  customDocName?: string
): NonNullable<CreateStatusSchema["document"]> | undefined {
  const key = item.result?.key;
  if (!key) return undefined;

  const fileName = item.file?.name || item.name;
  return {
    name: customDocName?.trim() || item.name || fileName,
    key,
    fileName,
    mimeType: item.type || item.file?.type || "application/octet-stream",
    sizeBytes: item.size ?? item.file?.size ?? 0,
    url: item.result?.url,
  };
}

export function CreateStatusForm({ orderId, onSuccess }: CreateStatusProps) {
  const [open, setOpen] = React.useState(false);
  const [docTitle, setDocTitle] = React.useState("");
  const [latestUpload, setLatestUpload] = React.useState<UploadedFileItem | null>(
    null
  );

  const trpc = useTRPC();

  const createStatusMutation = useMutation(
    trpc.adminMerchant.status.createStatus.mutationOptions({
      onSuccess: () => {
        form.reset();
        setDocTitle("");
        setLatestUpload(null);
        setOpen(false);
        onSuccess?.();
      },
    })
  );

  const form = useForm({
    defaultValues: {
      orderId,
      status: "IN_PROGRESS",
      note: "",
      document: undefined,
    } as CreateStatusSchema,
    validators: {
      onSubmit: createStatusSchema,
    },
    onSubmit: async ({ value }) => {
      await createStatusMutation.mutateAsync({
        ...value,
        orderId,
        note: value.note?.trim() ? value.note.trim() : undefined,
      });
    },
  });

  const handleFileSuccess = React.useCallback(
    (item: UploadedFileItem) => {
      setLatestUpload(item);
      const mapped = mapUploadItemToDocument(item, docTitle);
      form.setFieldValue("document", mapped);
    },
    [docTitle, form]
  );

  const handleDocTitleChange = (nextTitle: string) => {
    setDocTitle(nextTitle);
    if (latestUpload) {
      form.setFieldValue(
        "document",
        mapUploadItemToDocument(latestUpload, nextTitle)
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline">Update Status</Button>} />

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Order Status</DialogTitle>
          <DialogDescription>
            Update status for order <span className="font-mono">{orderId}</span>{" "}
            and optionally attach a supporting document.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
          className="space-y-4"
        >
          {/* Status */}
          <form.Field name="status">
            {(field) => {
              const hasError =
                field.state.meta.isTouched && field.state.meta.errors.length > 0;
              return (
                <div className="space-y-1.5">
                  <Label htmlFor="status-select">Status</Label>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) => {
                      if (val) {
                        field.handleChange(val as CreateStatusSchema["status"]);
                      }
                    }}
                  >
                    <SelectTrigger id="status-select" className="w-full">
                      <SelectValue placeholder="Select a status" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((statusOption) => (
                        <SelectItem key={statusOption} value={statusOption}>
                          {statusOption}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {hasError && (
                    <p className="text-sm text-destructive">
                      {String(field.state.meta.errors[0])}
                    </p>
                  )}
                </div>
              );
            }}
          </form.Field>

          {/* Note */}
          <form.Field name="note">
            {(field) => {
              const hasError =
                field.state.meta.isTouched && field.state.meta.errors.length > 0;
              return (
                <div className="space-y-1.5">
                  <Label htmlFor="status-note">Note (optional)</Label>
                  <Textarea
                    id="status-note"
                    placeholder="Add internal or customer-facing note..."
                    value={field.state.value ?? ""}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  {hasError && (
                    <p className="text-sm text-destructive">
                      {String(field.state.meta.errors[0])}
                    </p>
                  )}
                </div>
              );
            }}
          </form.Field>

          {/* Optional Document Display Name */}
          <div className="space-y-1.5">
            <Label htmlFor="doc-display-name">Document Label (optional)</Label>
            <Input
              id="doc-display-name"
              placeholder="Defaults to uploaded file name"
              value={docTitle}
              onChange={(e) => handleDocTitleChange(e.target.value)}
            />
          </div>

          {/* FileUpload */}
          <form.Field name="document">
            {(field) => (
              <div className="space-y-1.5">
                <Label>Attachment (optional)</Label>
                <FileUpload
                  multiple={false}
                  maxFiles={1}
                  maxSize={10 * 1024 * 1024}
                  accept={["application/pdf", "image/*"]}
                  title="Upload supporting document"
                  description="PDF or image up to 10 MB"
                  onSuccess={(item: UploadedFileItem) => {
                    handleFileSuccess(item);
                    field.handleBlur();
                  }}
                />
                {field.state.value && (
                  <div className="flex items-center justify-between rounded-md border px-3 py-2 text-xs">
                    <span className="truncate font-medium">
                      {field.state.value.name} ({field.state.value.fileName})
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setLatestUpload(null);
                        field.handleChange(undefined);
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                )}
                {field.state.meta.errors.length > 0 && (
                  <p className="text-sm text-destructive">
                    {String(field.state.meta.errors[0])}
                  </p>
                )}
              </div>
            )}
          </form.Field>

          {createStatusMutation.error && (
            <p className="text-sm text-destructive">
              {createStatusMutation.error.message}
            </p>
          )}

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <form.Subscribe
              selector={(state) => [state.canSubmit, state.isSubmitting]}
            >
              {([canSubmit, isSubmitting]) => (
                <Button
                  type="submit"
                  disabled={!canSubmit || isSubmitting || createStatusMutation.isPending}
                >
                  {createStatusMutation.isPending || isSubmitting
                    ? "Saving..."
                    : "Save Status"}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}