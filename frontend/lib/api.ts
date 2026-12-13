// URL base centralizada del backend (.NET API)
// Se configura en frontend/.env.local con NEXT_PUBLIC_API_URL
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5274"
).replace(/\/+$/, "");

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_URL}${normalized}`;
}

// Petición autenticada usando la cookie HttpOnly (sin tokens en localStorage)
export function authFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(apiUrl(path), {
    ...init,
    credentials: "include",
  });
}

// Cierra sesión eliminando la cookie HttpOnly en el servidor
export async function logoutSession(): Promise<void> {
  try {
    await fetch(apiUrl("/api/auth/logout"), {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // Si el backend no responde, igual limpiamos rastros legacy en cliente
  }
  if (typeof window !== "undefined") {
    localStorage.removeItem("authToken");
    localStorage.removeItem("userRol");
    localStorage.removeItem("userName");
  }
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
