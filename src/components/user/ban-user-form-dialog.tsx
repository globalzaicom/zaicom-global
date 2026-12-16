"use client";

import * as React from "react";
import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";
import { banUserSchema, type BanUsersSchema } from "@/lib/types/user";
import { authClient } from "@/lib/auth-client";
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
import { Textarea } from "@/components/ui/textarea";

interface BanUserFormDialogProps {
    userId: string;
    onSuccess?: () => void;
    trigger?: React.ReactNode;
}

export function BanUserFormDialog({
                                      userId,
                                      onSuccess,
                                      trigger,
                                  }: BanUserFormDialogProps) {
    const [open, setOpen] = React.useState(false);

    const form = useForm({
        defaultValues: {
            userId,
            banReason: undefined,
            banExpiresIn: 0,
        } as BanUsersSchema,
        validators: {
            onSubmit: banUserSchema,
        },
        onSubmit: async ({ value }) => {
            const parsed = banUserSchema.safeParse(value);
            if (!parsed.success) {
                return;
            }

            const { error } = await authClient.admin.banUser({
                userId: parsed.data.userId,
                banReason: parsed.data.banReason || undefined,
                banExpiresIn: parsed.data.banExpiresIn,
            });

            if (error) {
                toast.error(error.message ?? "Failed to ban user.");
                return;
            }

            toast.success("User banned successfully.");
            form.reset();
            setOpen(false);
            onSuccess?.();
        },
    });

    React.useEffect(() => {
        form.setFieldValue("userId", userId);
    }, [userId, form]);

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (!nextOpen) {
            form.reset();
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger
                render={
                    trigger ? (
                        (trigger as React.ReactElement)
                    ) : (
                        <Button variant="destructive" size="sm">
                            Ban User
                        </Button>
                    )
                }
            />

            <DialogContent className="sm:max-w-[440px]">
                <DialogHeader>
                    <DialogTitle>Ban User</DialogTitle>
                    <DialogDescription>
                        Restrict account access for user{" "}
                        <span className="font-mono text-xs">{userId}</span>. Leave
                        expiration blank for a permanent ban.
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
                    <form.Field name="banReason">
                        {(field) => {
                            const hasError =
                                field.state.meta.isTouched && field.state.meta.errors.length > 0;
                            const firstError = field.state.meta.errors[0];
                            const errorMessage =
                                typeof firstError === "string"
                                    ? firstError
                                    : firstError && typeof firstError === "object" && "message" in firstError
                                        ? String(firstError.message)
                                        : undefined;

                            return (
                                <div className="space-y-1.5">
                                    <Label htmlFor={field.name}>Ban Reason</Label>
                                    <Textarea
                                        id={field.name}
                                        name={field.name}
                                        rows={3}
                                        placeholder="e.g., Spamming, terms violation..."
                                        value={field.state.value ?? ""}
                                        onBlur={field.handleBlur}
                                        onChange={(e) =>
                                            field.handleChange(
                                                e.target.value === "" ? undefined : e.target.value,
                                            )
                                        }
                                        aria-invalid={hasError}
                                    />
                                    {hasError && errorMessage && (
                                        <p className="text-destructive text-xs">{errorMessage}</p>
                                    )}
                                </div>
                            );
                        }}
                    </form.Field>

                    <form.Field name="banExpiresIn">
                        {(field) => {
                            const hasError =
                                field.state.meta.isTouched && field.state.meta.errors.length > 0;
                            const firstError = field.state.meta.errors[0];
                            const errorMessage =
                                typeof firstError === "string"
                                    ? firstError
                                    : firstError && typeof firstError === "object" && "message" in firstError
                                        ? String(firstError.message)
                                        : undefined;

                            return (
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor={field.name}>Expires In (seconds)</Label>
                                        <div className="flex gap-1">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="xs"
                                                onClick={() => field.handleChange(60 * 60 * 24)}
                                            >
                                                1d
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="xs"
                                                onClick={() => field.handleChange(60 * 60 * 24 * 7)}
                                            >
                                                7d
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="xs"
                                                onClick={() => field.handleChange(60 * 60 * 24 * 30)}
                                            >
                                                30d
                                            </Button>
                                        </div>
                                    </div>
                                    <Input
                                        id={field.name}
                                        name={field.name}
                                        type="number"
                                        min={0}
                                        placeholder="Permanent if left empty (e.g., 604800 for 7d)"
                                        value={field.state.value ?? ""}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => {
                                            const raw = e.target.value;
                                            if (raw === "") {
                                                field.handleChange(undefined);
                                                return;
                                            }
                                            const num = Number(raw);
                                            field.handleChange(Number.isNaN(num) ? undefined : num);
                                        }}
                                        aria-invalid={hasError}
                                    />
                                    {hasError && errorMessage && (
                                        <p className="text-destructive text-xs">{errorMessage}</p>
                                    )}
                                </div>
                            );
                        }}
                    </form.Field>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <form.Subscribe
                            selector={(state) => [state.canSubmit, state.isSubmitting]}
                        >
                            {([canSubmit, isSubmitting]) => (
                                <Button
                                    type="submit"
                                    variant="destructive"
                                    disabled={!canSubmit || isSubmitting}
                                >
                                    {isSubmitting ? "Banning..." : "Confirm Ban"}
                                </Button>
                            )}
                        </form.Subscribe>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}