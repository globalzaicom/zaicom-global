"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { FolderPlus, Link2, Loader2, RotateCcw, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";
import {
  createCategorySchema,
  type CreateCategorySchema,
} from "@/lib/types/category";
import { useTRPC } from "@/trpc/client";
import { useState } from "react";
import slugify from "slugify";

interface CreateCategoryFormProps {
  categoryId?: string;
}

export function CreateCategoryForm({ categoryId }: CreateCategoryFormProps) {
  const trpc = useTRPC();
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);

  const defaultValues: CreateCategorySchema = {
    name: "",
    slug: "",
    description: "",
    parentId: categoryId ?? undefined,
  };

  const createCategoryMutation = useMutation(
    trpc.admin.category.createCategory.mutationOptions()
  );

  const form = useForm({
    defaultValues,
    validators: {
      onSubmit: createCategorySchema,
    },
    onSubmit: async ({ value }) => {
      await toast.promise(createCategoryMutation.mutateAsync(value), {
        loading: "Creating category...",
        success: "Category created successfully!",
        error: (err) => `Error creating category: ${err.message}`,
      });
      form.reset();
      setIsSlugManuallyEdited(false);
    },
  });

  const handleReset = () => {
    form.reset();
    setIsSlugManuallyEdited(false);
  };

  return (
    <Card className="w-full max-w-xl overflow-hidden border-border/60 shadow-sm">
      <CardHeader className="space-y-1.5 bg-muted/30 pb-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
            <FolderPlus className="size-5" />
          </div>
          <div className="space-y-0.5">
            <CardTitle className="text-lg font-semibold tracking-tight">
              Create Category
            </CardTitle>
            <CardDescription className="text-sm">
              Organize your catalog with a clear name, URL slug, and summary.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="pt-6">
        <form
          id="create-category-form"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
        >
          <FieldGroup className="space-y-5">
            {/* Category Name */}
            <form.Field
              name="name"
              children={(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Category Name</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => {
                        const nextName = e.target.value;
                        field.handleChange(nextName);
                        if (!isSlugManuallyEdited) {
                          form.setFieldValue("slug", slugify(nextName));
                        }
                      }}
                      aria-invalid={isInvalid}
                      placeholder="e.g. Industrial Automation"
                      autoComplete="off"
                      className="h-10"
                    />
                    {isInvalid && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            />

            {/* Slug */}
            <form.Field
              name="slug"
              children={(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <div className="flex items-center justify-between">
                      <FieldLabel htmlFor={field.name}>URL Slug</FieldLabel>
                      {isSlugManuallyEdited && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsSlugManuallyEdited(false);
                            form.setFieldValue(
                              "slug",
                              slugify(form.getFieldValue("name"))
                            );
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                          <Sparkles className="size-3" />
                          Auto-sync with name
                        </button>
                      )}
                    </div>
                    <InputGroup className="h-10">
                      <InputGroupAddon align="inline-start">
                        <InputGroupText className="gap-1.5 text-muted-foreground">
                          <Link2 className="size-3.5" />
                          <span>/categories/</span>
                        </InputGroupText>
                      </InputGroupAddon>
                      <Input
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => {
                          setIsSlugManuallyEdited(true);
                          field.handleChange(slugify(e.target.value));
                        }}
                        aria-invalid={isInvalid}
                        placeholder="industrial-automation"
                        autoComplete="off"
                        className="border-0 bg-transparent font-mono text-sm shadow-none focus-visible:ring-0"
                      />
                    </InputGroup>
                    <FieldDescription>
                      Unique URL-friendly identifier used in public routes.
                    </FieldDescription>
                    {isInvalid && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            />

            {/* Description */}
            <form.Field
              name="description"
              children={(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;
                const charCount = (field.state.value ?? "").length;
                const maxChars = 250;

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Description</FieldLabel>
                    <InputGroup>
                      <InputGroupTextarea
                        id={field.name}
                        name={field.name}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="Briefly describe the items or services grouped under this category..."
                        rows={4}
                        maxLength={maxChars}
                        className="min-h-24 resize-none"
                        aria-invalid={isInvalid}
                      />
                      <InputGroupAddon
                        align="block-end"
                        className="justify-between border-t border-border/50 bg-muted/20 px-3 py-1.5"
                      >
                        <span className="text-xs text-muted-foreground">
                          Shown in category headers and search previews
                        </span>
                        <InputGroupText
                          className={`tabular-nums text-xs ${
                            charCount >= maxChars
                              ? "font-medium text-destructive"
                              : "text-muted-foreground"
                          }`}
                        >
                          {charCount}/{maxChars}
                        </InputGroupText>
                      </InputGroupAddon>
                    </InputGroup>
                    {isInvalid && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            />
          </FieldGroup>
        </form>
      </CardContent>

      <Separator />

      <CardFooter className="flex items-center justify-end gap-2.5 bg-muted/20 py-4">
        <form.Subscribe
          selector={(state) => [
            state.canSubmit,
            state.isSubmitting,
            state.isDirty,
          ]}
          children={([canSubmit, isSubmitting, isDirty]) => (
            <>
              <Button
                type="button"
                variant="ghost"
                onClick={handleReset}
                disabled={!isDirty || isSubmitting}
                className="gap-1.5"
              >
                <RotateCcw className="size-4" />
                Reset
              </Button>
              <Button
                type="submit"
                form="create-category-form"
                disabled={!canSubmit || isSubmitting}
                className="min-w-36 gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <FolderPlus className="size-4" />
                    Create Category
                  </>
                )}
              </Button>
            </>
          )}
        />
      </CardFooter>
    </Card>
  );
}