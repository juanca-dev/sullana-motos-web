"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast, Toaster } from "react-hot-toast";
import Link from "next/link";
import {
  Bike,
  Eye,
  EyeOff,
  Loader2,
  Check,
  ShieldCheck,
  User,
  Lock,
} from "lucide-react";
import { apiUrl } from "@/lib/api";
import {
  loginSchema,
  registerSchema,
  evaluarRequisitosPassword,
} from "@/lib/authSchema";

interface FieldErrors {
  username?: string;
  password?: string;
  confirmPassword?: string;
}

export default function LoginPage() {
  const [modo, setModo] = useState<"login" | "register">("login");
  const [form, setForm] = useState({
    username: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [cargando, setCargando] = useState(false);

  const router = useRouter();
  const isRegister = modo === "register";
  const requisitosPassword = evaluarRequisitosPassword(form.password);

  const cambiarModo = (nuevoModo: "login" | "register") => {
    setModo(nuevoModo);
    setErrors({});
    setForm((prev) => ({ ...prev, password: "", confirmPassword: "" }));
    setShowPassword(false);
    setShowConfirm(false);
  };

  const validarCampo = (
    campo: keyof FieldErrors,
    valor: string,
    siguienteEstado = { ...form, [campo]: valor }
  ) => {
    const schema = isRegister ? registerSchema : loginSchema;
    const resultado = schema.safeParse(siguienteEstado);
    if (resultado.success) {
      setErrors((prev) => ({ ...prev, [campo]: undefined }));
      return;
    }
    const issue = resultado.error.issues.find((i) => i.path[0] === campo);
    setErrors((prev) => ({ ...prev, [campo]: issue?.message }));
  };

  const manejarSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (cargando) return;

    const schema = isRegister ? registerSchema : loginSchema;
    const validacion = schema.safeParse(form);

    if (!validacion.success) {
      const nuevosErrores: FieldErrors = {};
      for (const issue of validacion.error.issues) {
        const key = issue.path[0] as keyof FieldErrors;
        if (!nuevosErrores[key]) nuevosErrores[key] = issue.message;
      }
      setErrors(nuevosErrores);
      toast.error("Revisa los campos marcados en rojo");
      return;
    }

    setErrors({});
    setCargando(true);

    const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
    const payload = {
      username: validacion.data.username,
      password: validacion.data.password,
    };

    try {
      const res = await fetch(apiUrl(endpoint), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (res.status === 429) {
        const msg = await res.text();
        toast.error(msg || "Demasiados intentos. Espera 1 minuto.");
        return;
      }

      if (res.ok) {
        if (isRegister) {
          toast.success("¡Cuenta creada con éxito! Ahora inicia sesión.");
          cambiarModo("login");
        } else {
          const data = (await res.json()) as { username: string; rol: string };
          toast.success(`¡Bienvenido ${data.username}! 🏍️`);
          router.replace("/admin");
          router.refresh();
        }
      } else if (res.status === 401) {
        toast.error("Credenciales incorrectas");
      } else {
        const errorMsg = await res.text();
        toast.error(errorMsg || "No se pudo completar la operación");
      }
    } catch (error) {
      console.error("Error de conexión:", error);
      toast.error("No se pudo conectar con el servidor de C#");
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0a0e17] flex items-center justify-center p-6 text-white font-sans">
      <Toaster />
      <div className="bg-[#141b2d] p-8 sm:p-10 rounded-[2.5rem] border border-gray-800/90 w-full max-w-md shadow-2xl">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 mb-7 justify-center hover:opacity-85 transition-opacity group"
        >
          <div className="bg-orange-600 p-2.5 rounded-xl group-hover:scale-110 transition-transform shadow-lg shadow-orange-900/40">
            <Bike size={20} className="text-white" />
          </div>
          <span className="text-lg font-black uppercase tracking-tighter italic text-white">
            Sullana Motos
          </span>
        </Link>

        {/* Pestañas claras: Iniciar Sesión | Crear Cuenta */}
        <div className="grid grid-cols-2 gap-2 bg-[#0a0e17] p-1.5 rounded-2xl border border-gray-800 mb-7">
          <button
            type="button"
            onClick={() => cambiarModo("login")}
            className={`py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all cursor-pointer ${
              !isRegister
                ? "bg-orange-600 text-white shadow-lg shadow-orange-900/30"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => cambiarModo("register")}
            className={`py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all cursor-pointer ${
              isRegister
                ? "bg-orange-600 text-white shadow-lg shadow-orange-900/30"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Crear Cuenta
          </button>
        </div>

        <h1 className="text-2xl font-black mb-1 text-center text-white uppercase italic tracking-tight">
          {isRegister ? "Nuevo Acceso Staff" : "Panel de Control"}
        </h1>
        <p className="text-center text-[11px] text-gray-400 mb-6">
          {isRegister
            ? "Crea una cuenta segura para acceder al sistema"
            : "Ingresa tus credenciales verificadas"}
        </p>

        <form onSubmit={manejarSubmit} noValidate className="space-y-4">
          {/* Usuario */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 ml-1 mb-1.5 block">
              Usuario
            </label>
            <div className="relative">
              <User
                size={16}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                type="text"
                autoComplete="username"
                placeholder="ej. juancarlos_dev"
                value={form.username}
                onChange={(e) => {
                  const val = e.target.value;
                  const next = { ...form, username: val };
                  setForm(next);
                  if (errors.username) validarCampo("username", val, next);
                }}
                onBlur={(e) => validarCampo("username", e.target.value)}
                className={`w-full bg-[#0a0e17] border p-4 pl-11 rounded-2xl text-sm text-white outline-none transition-all ${
                  errors.username
                    ? "border-red-500 focus:border-red-400"
                    : "border-gray-800 focus:border-orange-500"
                }`}
              />
            </div>
            {errors.username && (
              <p className="text-[11px] text-red-400 mt-1.5 ml-1 font-medium">
                {errors.username}
              </p>
            )}
          </div>

          {/* Contraseña */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 ml-1 mb-1.5 block">
              Contraseña
            </label>
            <div className="relative">
              <Lock
                size={16}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => {
                  const val = e.target.value;
                  const next = { ...form, password: val };
                  setForm(next);
                  if (errors.password) validarCampo("password", val, next);
                  if (isRegister && form.confirmPassword) {
                    validarCampo("confirmPassword", form.confirmPassword, next);
                  }
                }}
                onBlur={(e) => validarCampo("password", e.target.value)}
                className={`w-full bg-[#0a0e17] border p-4 pl-11 pr-12 rounded-2xl text-sm text-white outline-none transition-all ${
                  errors.password
                    ? "border-red-500 focus:border-red-400"
                    : "border-gray-800 focus:border-orange-500"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-orange-400 transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && (
              <p className="text-[11px] text-red-400 mt-1.5 ml-1 font-medium">
                {errors.password}
              </p>
            )}

            {/* Checklist visual en tiempo real solo en registro */}
            {isRegister && (
              <div className="mt-3 bg-[#0a0e17]/80 border border-gray-800/80 rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {requisitosPassword.map((req) => (
                  <div
                    key={req.etiqueta}
                    className={`flex items-center gap-1.5 text-[10px] font-bold transition-colors ${
                      req.cumplida ? "text-green-400" : "text-gray-500"
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 ${
                        req.cumplida
                          ? "bg-green-500/20 text-green-400"
                          : "bg-gray-800 text-gray-600"
                      }`}
                    >
                      <Check size={9} strokeWidth={3} />
                    </span>
                    <span>{req.etiqueta}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Confirmar contraseña (solo en registro) */}
          {isRegister && (
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 ml-1 mb-1.5 block">
                Confirmar contraseña
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                />
                <input
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Repite tu contraseña"
                  value={form.confirmPassword}
                  onChange={(e) => {
                    const val = e.target.value;
                    const next = { ...form, confirmPassword: val };
                    setForm(next);
                    if (errors.confirmPassword) {
                      validarCampo("confirmPassword", val, next);
                    }
                  }}
                  onBlur={(e) => validarCampo("confirmPassword", e.target.value)}
                  className={`w-full bg-[#0a0e17] border p-4 pl-11 pr-12 rounded-2xl text-sm text-white outline-none transition-all ${
                    errors.confirmPassword
                      ? "border-red-500 focus:border-red-400"
                      : "border-gray-800 focus:border-orange-500"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? "Ocultar confirmación" : "Ver confirmación"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-orange-400 transition-colors cursor-pointer"
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-[11px] text-red-400 mt-1.5 ml-1 font-medium">
                  {errors.confirmPassword}
                </p>
              )}
            </div>
          )}

          {/* Botón submit con estado de carga */}
          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-orange-600 hover:bg-orange-500 disabled:opacity-60 disabled:cursor-not-allowed py-4 rounded-2xl font-black shadow-lg shadow-orange-900/40 active:scale-[0.99] transition-all text-white uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {cargando ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                {isRegister ? "Creando cuenta..." : "Verificando..."}
              </>
            ) : isRegister ? (
              "Registrar nueva cuenta"
            ) : (
              "Entrar al Sistema"
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-gray-800/80 flex items-center justify-center gap-2 text-[10px] text-gray-500 font-bold uppercase tracking-wider">
          <ShieldCheck size={14} className="text-orange-500" />
          <span>Sesión cifrada con JWT HttpOnly</span>
        </div>
      </div>
    </main>
  );
}
