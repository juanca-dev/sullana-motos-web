// URL base centralizada del backend (.NET API)
// Se configura en frontend/.env.local con NEXT_PUBLIC_API_URL
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5274"
).replace(/\/+$/, "");

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_URL}${normalized}`;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("authToken");
}

export function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getAuthToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}

export function saveSession(token: string, username: string, rol: string): void {
  const maxAge = 60 * 60 * 8; // 8 horas (igual que el JWT del backend)
  document.cookie = `authToken=${encodeURIComponent(token)}; path=/; max-age=${maxAge}; SameSite=Lax`;
  document.cookie = `userRol=${encodeURIComponent(rol)}; path=/; max-age=${maxAge}; SameSite=Lax`;
  localStorage.setItem("authToken", token);
  localStorage.setItem("userRol", rol);
  localStorage.setItem("userName", username);
}

export function clearSession(): void {
  document.cookie = "authToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
  document.cookie = "userRol=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
  localStorage.removeItem("authToken");
  localStorage.removeItem("userRol");
  localStorage.removeItem("userName");
}

export async function registrarCotizacion(payload: {
  tipo: "repuestos" | "mantenimiento";
  clienteNombre?: string;
  resumen: string;
  detalleJson: string;
  total: number;
}): Promise<string | undefined> {
  try {
    const res = await fetch(apiUrl("/api/cotizaciones"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as { codigo?: string };
    return data.codigo;
  } catch {
    return undefined;
  }
}
