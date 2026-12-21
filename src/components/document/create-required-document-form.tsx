"use client";

import * as React from "react";
import { useTRPC } from "@/trpc/client";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "@tanstack/react-form";
import {
    createDocumentRequirementWithServiceIdSchema,
    type CreateDocumentRequirementWithServiceIdSchema,
} from "@/lib/types/document";
import { toast } from "sonner"; // Or your preferred toast library

import { Button } from "@/components/ui/button";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Plus, Loader2 } from "lucide-react";

interface CreateRequiredDocumentFormProps {
    serviceId: string;
    success: () => void;
}

const MIME_TYPE_OPTIONS: {
    label: string;
    value: CreateDocumentRequirementWithServiceIdSchema["mimeType"];
}[] = [
    { label: "PDF Document (.pdf)", value: "application/pdf" },
    { label: "JPEG Image (.jpeg)", value: "image/jpeg" },
    { label: "JPG Image (.jpg)", value: "image/jpg" },
    { label: "PNG Image (.png)", value: "image/png" },
];

const SIZE_PRESETS = [
    { label: "500 KB", bytes: 500 * 1024 },
    { label: "1 MB", bytes: 1 * 1024 * 1024 },
    { label: "2 MB", bytes: 2 * 1024 * 1024 },
    { label: "5 MB", bytes: 5 * 1024 * 1024 },
    { label: "10 MB", bytes: 10 * 1024 * 1024 },
];

type SizeUnit = "MB" | "KB";

const BYTES_PER_UNIT: Record<SizeUnit, number> = {
    KB: 1024,
    MB: 1024 * 1024,
};

function bytesToUnitValue(bytes: number, unit: SizeUnit): string {
    if (!bytes) return "";
    const raw = bytes / BYTES_PER_UNIT[unit];
    return Number(raw.toFixed(2)).toString();
}

export function CreateRequiredDocumentForm({
    serviceId,
    success,
}: CreateRequiredDocumentFormProps) {
    const [open, setOpen] = React.useState(false);
    const [sizeUnit, setSizeUnit] = React.useState<SizeUnit>("MB");
    const trpc = useTRPC();

    const createRequiredDocumentMutation = useMutation(
        trpc.admin.document.createDocumentRequirement.mutationOptions({
            onSuccess: () => {
                toast.success("Document requirement added");
                // Invalidate relevant queries if needed:
                // queryClient.invalidateQueries({ queryKey: trpc.admin.document.list.queryKey({ serviceId }) });
                form.reset();
                setSizeUnit("MB");
                setOpen(false);
                success();
            },
            onError: (error) => {
                toast.error(error.message || "Failed to create document requirement");
            },
        })
    );

    const defaultValues: CreateDocumentRequirementWithServiceIdSchema = {
        serviceId,
        name: "",
        mimeType: "application/pdf",
        required: false,
        description: "",
        maxSizeBytes: 5 * 1024 * 1024,
    };

    const form = useForm({
        defaultValues,
        validators: {
            onChange: createDocumentRequirementWithServiceIdSchema,
        },
        onSubmit: async ({ value }) => {
            await createRequiredDocumentMutation.mutateAsync(value);
        },
    });

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (!nextOpen) {
            form.reset();
            setSizeUnit("MB");
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            {/* Note: Base UI DialogTrigger uses `render` instead of Radix's `asChild` */}
            <DialogTrigger render={<Button size="sm" />}>
                <Plus className="mr-2 h-4 w-4" />
                Add Document Requirement
            </DialogTrigger>

            <DialogContent className="sm:max-w-120">
                <DialogHeader>
                    <DialogTitle>Add Document Requirement</DialogTitle>
                    <DialogDescription>
                        Specify a document that applicants must provide for this service.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        form.handleSubmit();
                    }}
                    className="space-y-4 py-2"
                >
                    {/* Document Name */}
                    <form.Field
                        name="name"
                        children={(field) => {
                            const isInvalid =
                                field.state.meta.isTouched && !field.state.meta.isValid;
                            return (
                                <div className="space-y-2">
                                    <Label htmlFor={field.name}>Document Name</Label>
                                    <Input
                                        id={field.name}
                                        name={field.name}
                                        placeholder="e.g., Proof of Identity, Tax Return"
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        aria-invalid={isInvalid}
                                    />
                                    {isInvalid && (
                                        <p className="text-xs text-destructive">
                                            {field.state.meta.errors
                                                .map((err) =>
                                                    typeof err === "string" ? err : err?.message
                                                )
                                                .join(", ")}
                                        </p>
                                    )}
                                </div>
                            );
                        }}
                    />

                    {/* Allowed File Type (MIME Type) */}
                    <form.Field
                        name="mimeType"
                        children={(field) => {
                            const isInvalid =
                                field.state.meta.isTouched && !field.state.meta.isValid;
                            return (
                                <div className="space-y-2">
                                    <Label htmlFor={field.name}>Allowed File Type</Label>
                                    <Select
                                        value={field.state.value}
                                        onValueChange={(value) => {
                                            if (value) {
                                                field.handleChange(
                                                    value as CreateDocumentRequirementWithServiceIdSchema["mimeType"]
                                                );
                                            }
                                        }}
                                    >
                                        <SelectTrigger id={field.name} className="w-full">
                                            <SelectValue placeholder="Select a file format" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {MIME_TYPE_OPTIONS.map((option) => (
                                                <SelectItem key={option.value} value={option.value}>
                                                    {option.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {isInvalid && (
                                        <p className="text-xs text-destructive">
                                            {field.state.meta.errors
                                                .map((err) =>
                                                    typeof err === "string" ? err : err?.message
                                                )
                                                .join(", ")}
                                        </p>
                                    )}
                                </div>
                            );
                        }}
                    />

                    {/* Max File Size + Quick Select Presets */}
                    <form.Field
                        name="maxSizeBytes"
                        children={(field) => {
                            const isInvalid =
                                field.state.meta.isTouched && !field.state.meta.isValid;
                            const currentBytes = field.state.value ?? 0;

                            return (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor={field.name}>Max File Size</Label>
                                        <span className="text-xs text-muted-foreground">
                                            {currentBytes.toLocaleString()} bytes
                                        </span>
                                    </div>

                                    <div className="flex gap-2">
                                        <Input
                                            id={field.name}
                                            name={field.name}
                                            type="number"
                                            min={0.1}
                                            step="any"
                                            placeholder={sizeUnit === "MB" ? "5" : "500"}
                                            value={bytesToUnitValue(currentBytes, sizeUnit)}
                                            onBlur={field.handleBlur}
                                            onChange={(e) => {
                                                const parsed = parseFloat(e.target.value);
                                                if (Number.isNaN(parsed) || parsed < 0) {
                                                    field.handleChange(0);
                                                    return;
                                                }
                                                field.handleChange(
                                                    Math.round(parsed * BYTES_PER_UNIT[sizeUnit])
                                                );
                                            }}
                                            aria-invalid={isInvalid}
                                        />

                                        <Select
                                            value={sizeUnit}
                                            onValueChange={(value) => {
                                                if (value === "MB" || value === "KB") {
                                                    setSizeUnit(value);
                                                }
                                            }}
                                        >
                                            <SelectTrigger className="w-24 shrink-0">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="MB">MB</SelectItem>
                                                <SelectItem value="KB">KB</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                        {SIZE_PRESETS.map((preset) => {
                                            const isSelected = currentBytes === preset.bytes;
                                            return (
                                                <Button
                                                    key={preset.label}
                                                    type="button"
                                                    size="xs"
                                                    variant={isSelected ? "default" : "outline"}
                                                    onClick={() => {
                                                        setSizeUnit(
                                                            preset.bytes >= 1024 * 1024 ? "MB" : "KB"
                                                        );
                                                        field.handleChange(preset.bytes);
                                                        field.handleBlur();
                                                    }}
                                                >
                                                    {preset.label}
                                                </Button>
                                            );
                                        })}
                                    </div>

                                    {isInvalid && (
                                        <p className="text-xs text-destructive">
                                            {field.state.meta.errors
                                                .map((err) =>
                                                    typeof err === "string" ? err : err?.message
                                                )
                                                .join(", ")}
                                        </p>
                                    )}
                                </div>
                            );
                        }}
                    />

                    {/* Description */}
                    <form.Field
                        name="description"
                        children={(field) => {
                            const isInvalid =
                                field.state.meta.isTouched && !field.state.meta.isValid;
                            return (
                                <div className="space-y-2">
                                    <Label htmlFor={field.name}>Instructions / Description</Label>
                                    <Textarea
                                        id={field.name}
                                        name={field.name}
                                        placeholder="Provide instructions or formatting guidelines..."
                                        rows={3}
                                        value={field.state.value ?? ""}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        aria-invalid={isInvalid}
                                    />
                                    {isInvalid && (
                                        <p className="text-xs text-destructive">
                                            {field.state.meta.errors
                                                .map((err) =>
                                                    typeof err === "string" ? err : err?.message
                                                )
                                                .join(", ")}
                                        </p>
                                    )}
                                </div>
                            );
                        }}
                    />

                    {/* Required Toggle */}
                    <form.Field
                        name="required"
                        children={(field) => (
                            <div className="flex items-center justify-between rounded-lg border p-3">
                                <div className="space-y-0.5">
                                    <Label htmlFor={field.name} className="text-sm font-medium">
                                        Mandatory Document
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        Users cannot submit without uploading this file.
                                    </p>
                                </div>
                                <Switch
                                    id={field.name}
                                    checked={field.state.value}
                                    onCheckedChange={(checked) => field.handleChange(checked)}
                                />
                            </div>
                        )}
                    />

                    <DialogFooter className="pt-2">
                        {/* Base UI DialogClose uses `render` instead of Radix's `asChild` */}
                        <DialogClose
                            render={
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={createRequiredDocumentMutation.isPending}
                                />
                            }
                        >
                            Cancel
                        </DialogClose>

                        <form.Subscribe
                            selector={(state) => [state.canSubmit, state.isSubmitting]}
                            children={([canSubmit, isSubmitting]) => (
                                <Button
                                    type="submit"
                                    disabled={
                                        !canSubmit ||
                                        isSubmitting ||
                                        createRequiredDocumentMutation.isPending
                                    }
                                >
                                    {(isSubmitting ||
                                        createRequiredDocumentMutation.isPending) && (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    )}
                                    Save Requirement
                                </Button>
                            )}
                        />
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}