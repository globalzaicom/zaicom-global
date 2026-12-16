"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, X } from "lucide-react";

import { useTRPC } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import type { EditableCategory } from "./edit-category-dialog";

interface DeleteCategoryDialogProps {
    category: EditableCategory | null;
    onOpenChange: (open: boolean) => void;
    onSuccess?: () => void;
}

export function DeleteCategoryDialog({
                                         category,
                                         onOpenChange,
                                         onSuccess,
                                     }: DeleteCategoryDialogProps) {
    const trpc = useTRPC();
    const queryClient = useQueryClient();

    const deleteCategoryMutation = useMutation(
        trpc.admin.category.deleteCategory.mutationOptions({
            onSuccess: async () => {
                await queryClient.invalidateQueries({
                    queryKey: trpc.public.category.filterCategories.infiniteQueryKey(),
                });
                if (onSuccess) {
                    onSuccess();
                }
                onOpenChange(false);
            },
        })
    );

    const isDeleting = deleteCategoryMutation.isPending;

    const handleConfirmDelete = async () => {
        if (!category) return;
        await deleteCategoryMutation.mutateAsync(category.id);
    };

    return (
        <Dialog.Root
            open={Boolean(category)}
            onOpenChange={(open) => {
                if (!open && !isDeleting) {
                    deleteCategoryMutation.reset();
                    onOpenChange(false);
                }
            }}
        >
            <Dialog.Portal>
                <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]" />
                <Dialog.Popup className="bg-background fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                            <Dialog.Title className="text-base font-semibold">
                                Delete Category
                            </Dialog.Title>
                            <Dialog.Description className="text-muted-foreground text-xs leading-relaxed">
                                Are you sure you want to delete{" "}
                                <span className="text-foreground font-semibold">
                  {category?.name}
                </span>
                                ? This action cannot be undone.
                            </Dialog.Description>
                        </div>
                        <Dialog.Close
                            aria-label="Close delete dialog"
                            disabled={isDeleting}
                            className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors"
                        >
                            <X className="h-4 w-4" />
                        </Dialog.Close>
                    </div>

                    {deleteCategoryMutation.isError && (
                        <p className="text-destructive mt-3 text-xs font-medium">
                            {deleteCategoryMutation.error.message ||
                                "Failed to delete category."}
                        </p>
                    )}

                    <div className="mt-6 flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isDeleting}
                            onClick={() => {
                                deleteCategoryMutation.reset();
                                onOpenChange(false);
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={isDeleting}
                            onClick={() => void handleConfirmDelete()}
                        >
                            {isDeleting ? (
                                <>
                                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                    Deleting...
                                </>
                            ) : (
                                "Delete"
                            )}
                        </Button>
                    </div>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}