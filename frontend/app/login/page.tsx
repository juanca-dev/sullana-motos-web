"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast, Toaster } from "react-hot-toast";
import Link from "next/link";
import { Bike } from "lucide-react";

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", rol: "visitante" });
  const router = useRouter();

  const manejarSubmit = async () => {
    if (!form.username || !form.password) {
      toast.error("Llena todos los campos");
      return;
    }

    const urlBase = "http://localhost:5274"; 
    const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";

    try {
      const res = await fetch(`${urlBase}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        if (isRegister) {
          toast.success("¡Cuenta creada! Ahora inicia sesión.");
          setIsRegister(false);
        } else {
          const data = await res.json();
          
          // 🔑 GUARDAMOS LAS LLAVES
          document.cookie = `userRol=${data.rol}; path=/; max-age=3600`; 
          localStorage.setItem("userRol", data.rol);
          localStorage.setItem("userName", data.username);
          
          toast.success(`¡Bienvenido ${data.username}! 🏍️`);
          
          setTimeout(() => {
            router.push("/admin");
          }, 1000);
        }
      } else {
        const errorMsg = await res.text();
        toast.error(isRegister ? "Error al registrar: " + errorMsg : "Usuario o clave incorrectos");
      }
    } catch (error) {
      console.error("Error de conexión:", error);
      toast.error("No se pudo conectar con el servidor de C#");
    }
  };

  return (
    <main className="min-h-screen bg-black flex items-center justify-center p-6 text-white font-sans">
      <Toaster />
      <div className="bg-gray-900 p-10 rounded-3xl border border-gray-800 w-full max-w-md shadow-2xl">
        <Link href="/" className="flex items-center gap-2 mb-8 justify-center hover:opacity-80 transition-opacity group">
          <div className="bg-orange-600 p-2 rounded-xl group-hover:scale-110 transition-transform">
            <Bike size={20} className="text-white" />
          </div>
          <span className="text-lg font-black uppercase tracking-tighter italic text-white">Sullana Motos</span>
        </Link>

        <h2 className="text-3xl font-black mb-2 text-center text-orange-500 uppercase italic">
          {isRegister ? "Crear Cuenta" : "Iniciar Sesión"}
        </h2>
        
        <div className="space-y-4 mt-8">
          <input placeholder="Usuario" className="w-full bg-gray-800 p-4 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 transition-all text-white"
            onChange={(e) => setForm({ ...form, username: e.target.value })} />
            
          <input type="password" placeholder="Contraseña" className="w-full bg-gray-800 p-4 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 transition-all text-white"
            onChange={(e) => setForm({ ...form, password: e.target.value })} />

          {isRegister && (
            <select className="w-full bg-gray-800 p-4 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 transition-all text-white" 
              onChange={(e) => setForm({ ...form, rol: e.target.value })}>
              <option value="visitante">Visitante</option>
              <option value="admin">Administrador</option>
            </select>
          )}

          <button onClick={manejarSubmit} className="w-full bg-orange-600 py-4 rounded-xl font-bold shadow-lg shadow-orange-900/40 hover:scale-105 active:scale-95 transition-all text-white uppercase tracking-widest text-xs">
            {isRegister ? "Registrar nueva cuenta" : "Entrar al Sistema"}
          </button>

          <p className="text-center text-xs text-gray-500 cursor-pointer hover:text-white transition-colors mt-6 font-bold" onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? "¿Ya tienes cuenta? Inicia sesión" : "¿Eres del staff? Regístrate aquí"}
          </p>
        </div>
      </div>
    </main>
  );
} // <-- Esta llave es la que probablemente faltaba al final