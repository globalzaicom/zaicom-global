"use client";

import * as React from "react";
import { useForm } from "@tanstack/react-form";
import {
    Loader2,
    Eye,
    EyeOff,
    UserPlus,
    User,
    Mail,
    Lock,
} from "lucide-react";
import { toast } from "sonner";

import { createUserSchema, type CreateUserSchema } from "@/lib/types/user";
import { authClient } from "@/lib/auth-client";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from "@/components/ui/input-group";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

export function CreateUserForm() {
    const [showPassword, setShowPassword] = React.useState(false);

    const form = useForm({
        defaultValues: {
            name: "",
            email: "",
            password: "",
            role: "user",
        } as CreateUserSchema,
        validators: {
            onChange: createUserSchema,
        },
        onSubmit: async ({ value, formApi }) => {
            try {
                const { data, error } = await authClient.admin.createUser({
                    email: value.email,
                    password: value.password,
                    name: value.name,
                    role: value.role,
                    // data: { customField: "customValue" },
                });

                if (error) {
                    toast.error(error.message || "Failed to create user.");
                    return;
                }

                toast.success(`User ${data?.user?.name ?? value.name} created!`);
                formApi.reset();
            } catch (err) {
                toast.error("An unexpected error occurred.");
                console.error(err);
            }
        },
    });

    return (
        <Card className="w-full max-w-md mx-auto shadow-sm">
            <CardHeader className="space-y-1">
                <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary">
                        <UserPlus className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-xl font-semibold">
                        Create New User
                    </CardTitle>
                </div>
                <CardDescription>
                    Add a new account and assign their platform role.
                </CardDescription>
            </CardHeader>

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    form.handleSubmit();
                }}
            >
                <CardContent className="space-y-4">
                    {/* Name Field with InputGroup */}
                    <form.Field
                        name="name"
                        children={(field) => {
                            const hasError =
                                field.state.meta.isTouched &&
                                field.state.meta.errors.length > 0;

                            return (
                                <div className="space-y-2">
                                    <Label htmlFor={field.name}>Full Name</Label>
                                    <InputGroup data-invalid={hasError || undefined}>
                                        <InputGroupAddon align="inline-start">
                                            <User className="size-4 text-muted-foreground" />
                                        </InputGroupAddon>
                                        <InputGroupInput
                                            id={field.name}
                                            name={field.name}
                                            placeholder="James Smith"
                                            aria-invalid={hasError}
                                            value={field.state.value}
                                            onBlur={field.handleBlur}
                                            onChange={(e) => field.handleChange(e.target.value)}
                                        />
                                    </InputGroup>
                                    {hasError && (
                                        <p className="text-xs font-medium text-destructive">
                                            {field.state.meta.errors[0]?.message ??
                                                String(field.state.meta.errors[0])}
                                        </p>
                                    )}
                                </div>
                            );
                        }}
                    />

                    {/* Email Field with InputGroup */}
                    <form.Field
                        name="email"
                        children={(field) => {
                            const hasError =
                                field.state.meta.isTouched &&
                                field.state.meta.errors.length > 0;

                            return (
                                <div className="space-y-2">
                                    <Label htmlFor={field.name}>Email Address</Label>
                                    <InputGroup data-invalid={hasError || undefined}>
                                        <InputGroupAddon align="inline-start">
                                            <Mail className="size-4 text-muted-foreground" />
                                        </InputGroupAddon>
                                        <InputGroupInput
                                            id={field.name}
                                            name={field.name}
                                            type="email"
                                            placeholder="user@example.com"
                                            aria-invalid={hasError}
                                            value={field.state.value}
                                            onBlur={field.handleBlur}
                                            onChange={(e) => field.handleChange(e.target.value)}
                                        />
                                    </InputGroup>
                                    {hasError && (
                                        <p className="text-xs font-medium text-destructive">
                                            {field.state.meta.errors[0]?.message ??
                                                String(field.state.meta.errors[0])}
                                        </p>
                                    )}
                                </div>
                            );
                        }}
                    />

                    {/* Password Field with InputGroup + InputGroupButton */}
                    <form.Field
                        name="password"
                        children={(field) => {
                            const hasError =
                                field.state.meta.isTouched &&
                                field.state.meta.errors.length > 0;

                            return (
                                <div className="space-y-2">
                                    <Label htmlFor={field.name}>Password</Label>
                                    <InputGroup data-invalid={hasError || undefined}>
                                        <InputGroupAddon align="inline-start">
                                            <Lock className="size-4 text-muted-foreground" />
                                        </InputGroupAddon>
                                        <InputGroupInput
                                            id={field.name}
                                            name={field.name}
                                            type={showPassword ? "text" : "password"}
                                            placeholder="••••••••"
                                            aria-invalid={hasError}
                                            value={field.state.value}
                                            onBlur={field.handleBlur}
                                            onChange={(e) => field.handleChange(e.target.value)}
                                        />
                                        <InputGroupAddon align="inline-end">
                                            <InputGroupButton
                                                type="button"
                                                size="icon-xs"
                                                variant="ghost"
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                aria-label={
                                                    showPassword ? "Hide password" : "Show password"
                                                }
                                            >
                                                {showPassword ? (
                                                    <EyeOff className="size-4" />
                                                ) : (
                                                    <Eye className="size-4" />
                                                )}
                                            </InputGroupButton>
                                        </InputGroupAddon>
                                    </InputGroup>
                                    {hasError && (
                                        <p className="text-xs font-medium text-destructive">
                                            {field.state.meta.errors[0]?.message ??
                                                String(field.state.meta.errors[0])}
                                        </p>
                                    )}
                                </div>
                            );
                        }}
                    />

                    {/* Role Select Field */}
                    <form.Field
                        name="role"
                        children={(field) => {
                            const hasError =
                                field.state.meta.isTouched &&
                                field.state.meta.errors.length > 0;

                            return (
                                <div className="space-y-2">
                                    <Label htmlFor={field.name}>Account Role</Label>
                                    <Select
                                        value={field.state.value}
                                        onValueChange={(value) => {
                                            if (value) {
                                                field.handleChange(value as CreateUserSchema["role"]);
                                            }
                                        }}
                                    >
                                        <SelectTrigger
                                            id={field.name}
                                            className="w-full"
                                            aria-invalid={hasError}
                                        >
                                            <SelectValue placeholder="Select a role" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="user">User</SelectItem>
                                            <SelectItem value="merchant">Merchant</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {hasError && (
                                        <p className="text-xs font-medium text-destructive">
                                            {field.state.meta.errors[0]?.message ??
                                                String(field.state.meta.errors[0])}
                                        </p>
                                    )}
                                </div>
                            );
                        }}
                    />
                </CardContent>

                <CardFooter className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => form.reset()}>
                        Reset
                    </Button>
                    <form.Subscribe
                        selector={(state) => [state.canSubmit, state.isSubmitting]}
                        children={([canSubmit, isSubmitting]) => (
                            <Button type="submit" disabled={!canSubmit || isSubmitting}>
                                {isSubmitting && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                )}
                                {isSubmitting ? "Creating..." : "Create User"}
                            </Button>
                        )}
                    />
                </CardFooter>
            </form>
        </Card>
    );
}