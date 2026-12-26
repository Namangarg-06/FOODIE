const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/v1";

const TOKEN_KEY = "biteroute_admin_access_token";
const REFRESH_KEY = "biteroute_admin_refresh_token";

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(TOKEN_KEY);
}

export function getAdminRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(REFRESH_KEY);
}

export function setAdminToken(accessToken: string, refreshToken?: string) {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) {
      window.sessionStorage.setItem(REFRESH_KEY, refreshToken);
    }
  }
}

export function clearAdminToken() {
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(REFRESH_KEY);
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAdminToken(): Promise<string | null> {
  const refreshToken = getAdminRefreshToken();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
        const body = await res.json().catch(() => null);
        const tokens = body?.data?.tokens ?? body?.tokens ?? body?.data;
        if (!res.ok || !tokens?.accessToken) {
          clearAdminToken();
          return null;
        }
        setAdminToken(tokens.accessToken, tokens.refreshToken);
        return tokens.accessToken as string;
      } catch {
        clearAdminToken();
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function adminFetch<T>(
  path: string,
  options: RequestInit = {},
  _retried = false,
): Promise<T> {
  const token = getAdminToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (res.status === 401 && !_retried && !path.startsWith("/auth/")) {
    const newToken = await tryRefreshAdminToken();
    if (newToken) {
      return adminFetch<T>(path, options, true);
    }
    if (typeof window !== "undefined") {
      clearAdminToken();
      window.location.replace("/login");
    }
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      body?.error?.message ||
      body?.message ||
      `Request failed with status ${res.status}`;
    throw new Error(msg);
  }

  return (body?.data ?? body) as T;
}

export function formatINR(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isNaN(num) ? 0 : num);
}
