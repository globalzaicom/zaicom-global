
export const roleParser = (role?: string | null | undefined) => {
    return role === "user" || role === "admin" || role === "merchant"
        ? role
        : undefined;
};