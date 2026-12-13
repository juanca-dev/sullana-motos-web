// URL base centralizada del backend (.NET API)
// Se configura en frontend/.env.local con NEXT_PUBLIC_API_URL
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5274"
).replace(/\/+$/, "");

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_URL}${normalized}`;
}
