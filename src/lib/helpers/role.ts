export const ROLES = ["user", "admin", "merchant"] as const;
export type Role = (typeof ROLES)[number];

export const isRole = (role: unknown): role is Role =>
  typeof role === "string" && (ROLES as readonly string[]).includes(role);

/**
 * Parses a single role string into a narrowed Role union.
 * Returns undefined if empty, invalid, or a multi-role string like "merchant,user,admin".
 */
export const roleParser = (role?: string | null): Role | undefined => {
  if (!role) return undefined;
  const normalized = role.trim().toLowerCase();
  return isRole(normalized) ? normalized : undefined;
};

/**
 * Parses a single role or comma-separated string (e.g. "merchant,user,admin")
 * into a deduplicated array of valid Role values.
 */
export const rolesParser = (roles?: string | null | string[]): Role[] => {
  if (!roles) return [];

  const rawList = Array.isArray(roles) ? roles : roles.split(",");
  const parsed: Role[] = [];

  for (const item of rawList) {
    const role = roleParser(item);
    if (role && !parsed.includes(role)) {
      parsed.push(role);
    }
  }

  return parsed;
};

/**
 * Returns a single Role only when exactly one valid role is present.
 * Returns undefined if empty, invalid, or multiple roles (e.g. "admin,merchant,user").
 */
export const singleRoleParser = (
  roles?: string | null | string[]
): Role | undefined => {
  const parsed = rolesParser(roles);
  return parsed.length === 1 ? parsed[0] : undefined;
};

/**
 * Returns valid single or multiple roles normalized as a comma-separated string,
 * or undefined if no valid roles are present.
 * Examples:
 * - "admin" -> "admin"
 * - "merchant,user,admin" -> "merchant,user,admin"
 * - " merchant , ADMIN " -> "merchant,admin"
 * - "" / null / "invalid" -> undefined
 */
export const roleStringParser = (
  roles?: string | null | string[]
): string | undefined => {
  const parsed = rolesParser(roles);
  return parsed.length > 0 ? parsed.join(",") : undefined;
};

/**
 * Helper to check if the session has a specific role.
 */
export const hasRole = (
  roles?: string | null | string[],
  targetRole?: Role
): boolean => {
  if (!targetRole) return false;
  return rolesParser(roles).includes(targetRole);
};

