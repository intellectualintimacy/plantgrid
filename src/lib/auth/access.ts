export type UserRole = "admin" | "supplier" | "customer";

const ROLES = ["admin", "supplier", "customer"] as const;

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && ROLES.some((role) => role === value);
}

export function roleHome(role: UserRole): string {
  if (role === "admin") return "/admin/requests";
  if (role === "supplier") return "/partner/fleet";
  return "/dashboard";
}

function isProtected(pathname: string): boolean {
  return (
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/partner" ||
    pathname.startsWith("/partner/")
  );
}

/**
 * Optimistic route decision shared by the Next.js proxy and page guards.
 * Returns a redirect path, or null when the request may continue.
 * A null role means "no authenticated user".
 */
export function guardPath(pathname: string, role: UserRole | null): string | null {
  if (!role) {
    return isProtected(pathname) ? "/login" : null;
  }

  if (pathname === "/login" || pathname.startsWith("/login/")) {
    return roleHome(role);
  }

  if (pathname.startsWith("/admin") && role !== "admin") {
    return roleHome(role);
  }

  if (pathname.startsWith("/partner") && role === "customer") {
    return "/dashboard";
  }

  if (
    (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) &&
    role !== "customer"
  ) {
    return roleHome(role);
  }

  return null;
}
