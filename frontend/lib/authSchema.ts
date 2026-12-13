import { z } from "zod";

const usernameRegex = /^[a-zA-Z0-9._-]+$/;

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Ingresa tu usuario (mínimo 3 caracteres)")
    .max(20, "Máximo 20 caracteres")
    .regex(usernameRegex, "Solo letras, números, punto, guion o guion bajo"),
  password: z.string().min(1, "Ingresa tu contraseña"),
});

export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(4, "El usuario debe tener mínimo 4 caracteres")
      .max(20, "El usuario puede tener máximo 20 caracteres")
      .regex(
        usernameRegex,
        "Solo letras, números, punto (.), guion (-) o guion bajo (_). Sin espacios."
      ),
    password: z
      .string()
      .min(8, "Mínimo 8 caracteres")
      .max(64, "Máximo 64 caracteres")
      .regex(/[A-Z]/, "Debe incluir al menos una letra mayúscula")
      .regex(/[a-z]/, "Debe incluir al menos una letra minúscula")
      .regex(/\d/, "Debe incluir al menos un número")
      .regex(/[^a-zA-Z0-9]/, "Debe incluir al menos un carácter especial (!@#$%...)"),
    confirmPassword: z.string().min(1, "Confirma tu contraseña"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden",
  });

export interface ReglaPassword {
  etiqueta: string;
  cumplida: boolean;
}

export function evaluarRequisitosPassword(password: string): ReglaPassword[] {
  return [
    { etiqueta: "Mínimo 8 caracteres", cumplida: password.length >= 8 },
    { etiqueta: "Una mayúscula (A-Z)", cumplida: /[A-Z]/.test(password) },
    { etiqueta: "Una minúscula (a-z)", cumplida: /[a-z]/.test(password) },
    { etiqueta: "Un número (0-9)", cumplida: /\d/.test(password) },
    { etiqueta: "Un símbolo (!@#$%)", cumplida: /[^a-zA-Z0-9]/.test(password) },
  ];
}
