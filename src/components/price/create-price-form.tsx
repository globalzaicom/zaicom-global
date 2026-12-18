"use client";

import * as React from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import {
    createPriceWithServiceIdSchema,
    type CreatePriceWithServiceIdSchema,
} from "@/lib/types/price";
import { toast } from "@/components/ui/toast";
import { Plus, Percent, IndianRupee, Calculator, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

interface CreatePriceFormProps {
    serviceId: string;
    success: () => void;
}

export function CreatePriceForm({ serviceId, success }: CreatePriceFormProps) {
    const [open, setOpen] = React.useState(false);
    const trpc = useTRPC();
    const queryClient = useQueryClient();

    const createPriceMutation = useMutation(
        trpc.admin.price.createPrice.mutationOptions({
            onSuccess: async () => {
                toast.add({
                    type: "success",
                    description: "Pricing tier created successfully",
                });
                await queryClient.invalidateQueries();
                form.reset();
                setOpen(false);
                success();
            },
            onError: (error) => {
                toast.add({
                    type: "error",
                    description: error.message || "Failed to create price",
                });
            },
        })
    );

    const calculateFinalPrice = (
        amount: number,
        commType: "PERCENTAGE" | "FIXED",
        commValue: number,
        gst: number
    ) => {
        const base = Number(amount) || 0;
        const comm = Number(commValue) || 0;
        const taxRate = Math.min(100, Math.max(0, Number(gst) || 0));

        const commissionAmount =
            commType === "PERCENTAGE" ? (base * comm) / 100 : comm;
        const taxableBase = base + commissionAmount;
        const gstAmount = (taxableBase * taxRate) / 100;
        const total = taxableBase + gstAmount;

        return Number(total.toFixed(2));
    };

    const form = useForm({
        defaultValues: {
            serviceId,
            amount: 0,
            commType: "PERCENTAGE",
            commValue: 0,
            gst: 18,
            finalPrice: 0,
            isActive: true,
        } as CreatePriceWithServiceIdSchema,
        validators: {
            onChange: createPriceWithServiceIdSchema,
        },
        onSubmit: async ({ value }) => {
            await createPriceMutation.mutateAsync(value);
        },
    });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button className="gap-2" />}>
                <Plus className="h-4 w-4" />
                Add Pricing
            </DialogTrigger>

            <DialogContent className="sm:max-w-115">
                <DialogHeader>
                    <DialogTitle>Create Service Price</DialogTitle>
                    <DialogDescription>
                        Configure the base amount (₹), commission, and GST rate (0–100%). Final price updates automatically.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        form.handleSubmit();
                    }}
                    className="space-y-5 pt-2"
                >
                    {/* Base Amount */}
                    <form.Field
                        name="amount"
                        listeners={{
                            onChange: ({ value, fieldApi }) => {
                                const commType = fieldApi.form.getFieldValue("commType");
                                const commValue = fieldApi.form.getFieldValue("commValue");
                                const gst = fieldApi.form.getFieldValue("gst");
                                fieldApi.form.setFieldValue(
                                    "finalPrice",
                                    calculateFinalPrice(value, commType, commValue, gst)
                                );
                            },
                        }}
                    >
                        {(field) => (
                            <div className="space-y-2">
                                <Label htmlFor={field.name}>Base Amount (₹)</Label>
                                <div className="relative flex items-center">
                                    <IndianRupee className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                                    <Input
                                        id={field.name}
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        placeholder="0.00"
                                        className="pl-9 tabular-nums"
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(e) =>
                                            field.handleChange(e.target.valueAsNumber || 0)
                                        }
                                    />
                                </div>
                                {field.state.meta.errors.length > 0 && (
                                    <p className="text-destructive text-xs">
                                        {field.state.meta.errors[0]?.message}
                                    </p>
                                )}
                            </div>
                        )}
                    </form.Field>

                    {/* Commission Type & Value Grid */}
                    <div className="grid grid-cols-2 gap-4">
                        <form.Field
                            name="commType"
                            listeners={{
                                onChange: ({ value, fieldApi }) => {
                                    const amount = fieldApi.form.getFieldValue("amount");
                                    const commValue = fieldApi.form.getFieldValue("commValue");
                                    const gst = fieldApi.form.getFieldValue("gst");
                                    fieldApi.form.setFieldValue(
                                        "finalPrice",
                                        calculateFinalPrice(amount, value, commValue, gst)
                                    );
                                },
                            }}
                        >
                            {(field) => (
                                <div className="space-y-2">
                                    <Label>Commission Type</Label>
                                    <Select
                                        value={field.state.value}
                                        onValueChange={(val) =>
                                            field.handleChange(val as "PERCENTAGE" | "FIXED")
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                                            <SelectItem value="FIXED">Fixed Amount (₹)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </form.Field>

                        <form.Field
                            name="commValue"
                            listeners={{
                                onChange: ({ value, fieldApi }) => {
                                    const amount = fieldApi.form.getFieldValue("amount");
                                    const commType = fieldApi.form.getFieldValue("commType");
                                    const gst = fieldApi.form.getFieldValue("gst");
                                    fieldApi.form.setFieldValue(
                                        "finalPrice",
                                        calculateFinalPrice(amount, commType, value, gst)
                                    );
                                },
                            }}
                        >
                            {(field) => (
                                <div className="space-y-2">
                                    <Label htmlFor={field.name}>Commission Value</Label>
                                    <form.Subscribe selector={(state) => state.values.commType}>
                                        {(commType) => (
                                            <div className="relative flex items-center">
                                                {commType === "PERCENTAGE" ? (
                                                    <Percent className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2" />
                                                ) : (
                                                    <IndianRupee className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                                                )}
                                                <Input
                                                    id={field.name}
                                                    type="number"
                                                    step="0.01"
                                                    min="0"
                                                    placeholder="0.00"
                                                    className={
                                                        commType === "FIXED"
                                                            ? "pl-9 tabular-nums"
                                                            : "pr-9 tabular-nums"
                                                    }
                                                    value={field.state.value}
                                                    onBlur={field.handleBlur}
                                                    onChange={(e) =>
                                                        field.handleChange(e.target.valueAsNumber || 0)
                                                    }
                                                />
                                            </div>
                                        )}
                                    </form.Subscribe>
                                    {field.state.meta.errors.length > 0 && (
                                        <p className="text-destructive text-xs">
                                            {field.state.meta.errors[0]?.message}
                                        </p>
                                    )}
                                </div>
                            )}
                        </form.Field>
                    </div>

                    {/* GST Tax Rate (0 - 100%) */}
                    <form.Field
                        name="gst"
                        listeners={{
                            onChange: ({ value, fieldApi }) => {
                                const amount = fieldApi.form.getFieldValue("amount");
                                const commType = fieldApi.form.getFieldValue("commType");
                                const commValue = fieldApi.form.getFieldValue("commValue");
                                fieldApi.form.setFieldValue(
                                    "finalPrice",
                                    calculateFinalPrice(amount, commType, commValue, value)
                                );
                            },
                        }}
                    >
                        {(field) => (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor={field.name}>GST Tax Rate (%)</Label>
                                    <span className="text-muted-foreground text-xs">
                                        0% – 100%
                                    </span>
                                </div>
                                <div className="relative flex items-center">
                                    <Percent className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2" />
                                    <Input
                                        id={field.name}
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        placeholder="18"
                                        className="pr-9 tabular-nums"
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => {
                                            const val = e.target.valueAsNumber;
                                            field.handleChange(
                                                Number.isNaN(val) ? 0 : Math.min(100, Math.max(0, val))
                                            );
                                        }}
                                    />
                                </div>
                                {field.state.meta.errors.length > 0 && (
                                    <p className="text-destructive text-xs">
                                        {field.state.meta.errors[0]?.message}
                                    </p>
                                )}
                            </div>
                        )}
                    </form.Field>

                    <Separator />

                    {/* Calculated Final Price Card */}
                    <form.Field name="finalPrice">
                        {(field) => (
                            <div className="bg-muted/50 flex items-center justify-between gap-3 rounded-lg border p-3.5">
                                <div className="flex items-center gap-2.5">
                                    <div className="bg-primary/10 text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-md">
                                        <Calculator className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <Label htmlFor={field.name} className="text-sm font-medium">
                                            Final Price (₹)
                                        </Label>
                                        <p className="text-muted-foreground text-xs">
                                            Base + Commission + GST
                                        </p>
                                    </div>
                                </div>
                                <div className="relative flex w-40 shrink-0 items-center">
                                    <IndianRupee className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                                    <Input
                                        id={field.name}
                                        type="number"
                                        step="0.01"
                                        className="pl-9 text-right font-semibold tabular-nums"
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(e) =>
                                            field.handleChange(e.target.valueAsNumber || 0)
                                        }
                                    />
                                </div>
                            </div>
                        )}
                    </form.Field>

                    {/* Active Status Toggle */}
                    <form.Field name="isActive">
                        {(field) => (
                            <div className="flex items-center justify-between rounded-lg border p-3.5">
                                <div className="space-y-0.5">
                                    <Label htmlFor={field.name} className="text-sm font-medium">
                                        Active Status
                                    </Label>
                                    <p className="text-muted-foreground text-xs">
                                        Make this pricing immediately available
                                    </p>
                                </div>
                                <Switch
                                    id={field.name}
                                    checked={field.state.value}
                                    onCheckedChange={field.handleChange}
                                />
                            </div>
                        )}
                    </form.Field>

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setOpen(false)}
                            disabled={createPriceMutation.isPending}
                        >
                            Cancel
                        </Button>
                        <form.Subscribe
                            selector={(state) => [state.canSubmit, state.isSubmitting]}
                        >
                            {([canSubmit, isSubmitting]) => (
                                <Button
                                    type="submit"
                                    disabled={!canSubmit || isSubmitting || createPriceMutation.isPending}
                                >
                                    {(isSubmitting || createPriceMutation.isPending) && (
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    )}
                                    Save Price
                                </Button>
                            )}
                        </form.Subscribe>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}