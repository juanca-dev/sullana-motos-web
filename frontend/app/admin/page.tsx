"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { 
  Plus, Trash2, Package, LogOut, Bike, 
  RefreshCcw, Pencil, Search, Calendar, Upload, CheckCircle2, XCircle, ShieldAlert,
  ShoppingCart, FileText, Table as TableIcon, History, AlertTriangle
} from "lucide-react";
import { toast, Toaster } from "react-hot-toast";
import { apiUrl, authFetch, logoutSession } from "@/lib/api";

// --- REPORTES ---
import { jsPDF } from "jspdf"; 
import autoTable from "jspdf-autotable"; 
import * as XLSX from "xlsx";

const CATEGORIAS = [
  "General",
  "Aceites",
  "Frenos",
  "Llantas",
  "Arrastre",
  "Eléctrico",
  "Motor",
  "Accesorios",
];

// --- INTERFACES ---
interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  imagenUrl?: string;
  categoria?: string;
  compatibilidad?: string;
}

interface Cita {
  id: number;
  clienteNombre: string;
  telefono: string;
  moto: string;
  fecha: string;
  hora: string;
  estado: "pendiente" | "confirmada" | "atendida" | "cancelada";
  fechaRegistro: string;
}

interface Cotizacion {
  id: number;
  codigo: string;
  tipo: "repuestos" | "mantenimiento";
  clienteNombre: string;
  resumen: string;
  detalleJson: string;
  total: number;
  estado: "pendiente" | "vendida" | "cancelada";
  fecha: string;
}

interface AuditLogItem {
  id: number;
  fecha: string;
  usuario: string;
  accion: string;
  entidad: string;
  detalle: string;
  ip: string;
}

interface Venta {
  id: number;
  productoId: number;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
  fecha: string;
  usuario: string;
}

export default function AdminDashboard() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [ventasRecientes, setVentasRecientes] = useState<Venta[]>([]);
  const [citas, setCitas] = useState<Cita[]>([]);
  const [cotizaciones, setCotizaciones] = useState<Cotizacion[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [vistaActiva, setVistaActiva] = useState<"inventario" | "citas" | "cotizaciones" | "auditoria">("inventario");
  const [cajaDelDia, setCajaDelDia] = useState(0);
  const [busqueda, setBusqueda] = useState("");
  const [usuario, setUsuario] = useState({ nombre: "", rol: "" });
  const [form, setForm] = useState({
    id: 0,
    nombre: "",
    precio: 0,
    stock: 0,
    imagenUrl: "",
    categoria: "General",
    compatibilidad: "",
  });
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState<number | null>(null);
  const [productoVenta, setProductoVenta] = useState<Producto | null>(null);
  const [cantidadVenta, setCantidadVenta] = useState(1);
  const [vendiendo, setVendiendo] = useState(false);

  const router = useRouter();
  const audioVenta = useRef<HTMLAudioElement | null>(null);

  // KPIs
  const totalItems = productos.length;
  const valorAlmacen = productos.reduce((acc, p) => acc + (p.precio * p.stock), 0);
  const alertasStock = productos.filter(p => p.stock < 5).length;

  const cargarProductos = useCallback(async () => {
    try {
      const res = await fetch(apiUrl("/api/productos"));
      const data = await res.json();
      setProductos(data);
    } catch { toast.error("Error de conexión"); }
  }, []);

  const cargarVentasHoy = useCallback(async () => {
    try {
      const res = await authFetch("/api/ventas/hoy");
      if (res.status === 401) {
        await logoutSession();
        router.replace("/login");
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setCajaDelDia(Number(data.totalCaja) || 0);
      setVentasRecientes(Array.isArray(data.ventas) ? data.ventas.slice(0, 5) : []);
    } catch {
      console.error("Error cargando ventas del día");
    }
  }, [router]);

  const cargarCitas = useCallback(async () => {
    try {
      const res = await authFetch("/api/citas");
      if (res.status === 401) {
        await logoutSession();
        router.replace("/login");
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setCitas(Array.isArray(data) ? data : []);
    } catch {
      console.error("Error cargando citas");
    }
  }, [router]);

  const cargarCotizaciones = useCallback(async () => {
    try {
      const res = await authFetch("/api/cotizaciones");
      if (res.status === 401) {
        await logoutSession();
        router.replace("/login");
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setCotizaciones(Array.isArray(data) ? data : []);
    } catch {
      console.error("Error cargando cotizaciones");
    }
  }, [router]);

  const cargarAuditoria = useCallback(async () => {
    try {
      const res = await authFetch("/api/audit-logs");
      if (!res.ok) return;
      const data = await res.json();
      setAuditLogs(Array.isArray(data) ? data : []);
    } catch {
      console.error("Error cargando auditoría");
    }
  }, []);

  useEffect(() => {
    let cancelado = false;
    const verificarSesion = async () => {
      try {
        // Verifica el JWT HttpOnly directamente en el servidor (.NET)
        const res = await authFetch("/api/auth/me");
        if (!res.ok) {
          await logoutSession();
          if (!cancelado) router.replace("/login");
          return;
        }
        const data = (await res.json()) as { username?: string; rol?: string };
        if (cancelado) return;
        const rolActual = data.rol || "visitante";
        setUsuario({
          nombre: data.username || "Usuario",
          rol: rolActual,
        });
        cargarProductos();
        cargarVentasHoy();
        cargarCitas();
        cargarCotizaciones();
        if (rolActual === "admin") cargarAuditoria();
        audioVenta.current = new Audio(
          "https://assets.mixkit.co/active_storage/sfx/2012/2012-preview.mp3"
        );
      } catch {
        if (!cancelado) toast.error("No se pudo verificar la sesión con el servidor");
      }
    };
    verificarSesion();
    return () => {
      cancelado = true;
    };
  }, [router, cargarProductos, cargarVentasHoy, cargarCitas, cargarCotizaciones, cargarAuditoria]);

  const manejarErrorAuth = (status: number): boolean => {
    if (status === 401) {
      logoutSession();
      toast.error("Sesión expirada. Vuelve a iniciar sesión.");
      router.replace("/login");
      return true;
    }
    if (status === 403) {
      toast.error("Solo administradores pueden realizar esta acción");
      return true;
    }
    return false;
  };

  const cerrarSesion = async () => {
    // 🔒 Elimina la cookie HttpOnly en el servidor
    await logoutSession();
    toast.success("Sesión cerrada correctamente");
    router.replace("/");
    router.refresh();
  };

  const abrirModalVenta = (p: Producto) => {
    if (p.stock <= 0) return toast.error("¡Sin Stock!");
    setProductoVenta(p);
    setCantidadVenta(1);
  };

  const confirmarVenta = async () => {
    if (!productoVenta || vendiendo) return;
    if (cantidadVenta < 1 || cantidadVenta > productoVenta.stock) {
      return toast.error(`Ingresa una cantidad entre 1 y ${productoVenta.stock}`);
    }

    setVendiendo(true);
    try {
      const res = await authFetch(`/api/productos/${productoVenta.id}/vender`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cantidad: cantidadVenta }),
      });

      if (manejarErrorAuth(res.status)) {
        setProductoVenta(null);
        return;
      }

      if (res.ok) {
        audioVenta.current?.play();
        toast.success(
          `Venta: ${productoVenta.nombre} (x${cantidadVenta}) — S/ ${(productoVenta.precio * cantidadVenta).toFixed(2)} 💰`
        );
        setProductoVenta(null);
        await Promise.all([cargarProductos(), cargarVentasHoy()]);
      } else {
        const msg = await res.text();
        toast.error(msg || "No se pudo registrar la venta");
      }
    } catch {
      toast.error("Error en la venta");
    } finally {
      setVendiendo(false);
    }
  };

  const prepararEdicion = (p: Producto) => {
    setForm({
      id: p.id,
      nombre: p.nombre,
      precio: p.precio,
      stock: p.stock,
      imagenUrl: p.imagenUrl || "",
      categoria: p.categoria || "General",
      compatibilidad: p.compatibilidad || "",
    });
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const subirImagen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubiendoFoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await authFetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      if (manejarErrorAuth(res.status)) return;
      if (res.ok) {
        const data = await res.json();
        setForm((prev) => ({ ...prev, imagenUrl: data.url }));
        toast.success("Foto subida correctamente");
      } else {
        const msg = await res.text();
        toast.error(msg || "No se pudo subir la imagen");
      }
    } catch {
      toast.error("Error subiendo la imagen");
    } finally {
      setSubiendoFoto(false);
      e.target.value = "";
    }
  };

  const cambiarEstadoCita = async (id: number, estado: Cita["estado"]) => {
    try {
      const res = await authFetch(`/api/citas/${id}/estado`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado }),
      });
      if (manejarErrorAuth(res.status)) return;
      if (res.ok) {
        toast.success(`Cita marcada como ${estado}`);
        cargarCitas();
      }
    } catch {
      toast.error("Error actualizando la cita");
    }
  };

  const eliminarCita = async (id: number) => {
    if (usuario.rol !== "admin") return toast.error("Solo administradores pueden eliminar citas");
    try {
      const res = await authFetch(`/api/citas/${id}`, {
        method: "DELETE",
      });
      if (manejarErrorAuth(res.status)) return;
      if (res.ok) {
        toast.success("Cita eliminada");
        cargarCitas();
      }
    } catch {
      toast.error("Error eliminando la cita");
    }
  };

  const convertirCotizacionEnVenta = async (cot: Cotizacion) => {
    try {
      const res = await authFetch(`/api/cotizaciones/${cot.id}/convertir-venta`, {
        method: "POST",
      });
      if (manejarErrorAuth(res.status)) return;
      if (res.ok) {
        audioVenta.current?.play();
        toast.success(`Cotización ${cot.codigo} convertida en venta 💰`);
        await Promise.all([cargarProductos(), cargarVentasHoy(), cargarCotizaciones()]);
      } else {
        const msg = await res.text();
        toast.error(msg || "No se pudo convertir la cotización");
      }
    } catch {
      toast.error("Error convirtiendo cotización");
    }
  };

  const cancelarCotizacion = async (id: number) => {
    try {
      const res = await authFetch(`/api/cotizaciones/${id}/estado`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: "cancelada" }),
      });
      if (manejarErrorAuth(res.status)) return;
      if (res.ok) {
        toast.success("Cotización cancelada");
        cargarCotizaciones();
      }
    } catch {
      toast.error("Error cancelando cotización");
    }
  };

  const eliminarCotizacion = async (id: number) => {
    if (usuario.rol !== "admin") return toast.error("Solo administradores pueden eliminar cotizaciones");
    try {
      const res = await authFetch(`/api/cotizaciones/${id}`, {
        method: "DELETE",
      });
      if (manejarErrorAuth(res.status)) return;
      if (res.ok) {
        toast.success("Cotización eliminada");
        cargarCotizaciones();
      }
    } catch {
      toast.error("Error eliminando cotización");
    }
  };

  const guardarProducto = async () => {
    if (!form.nombre || form.precio <= 0) return toast.error("Datos inválidos");
    const path = isEditing ? `/api/productos/${form.id}` : "/api/productos";
    const method = isEditing ? "PUT" : "POST";
    try {
      const res = await authFetch(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (manejarErrorAuth(res.status)) return;
      if (res.ok) {
        toast.success(isEditing ? "¡Actualizado!" : "¡Guardado!");
        setIsEditing(false);
        setForm({
          id: 0,
          nombre: "",
          precio: 0,
          stock: 0,
          imagenUrl: "",
          categoria: "General",
          compatibilidad: "",
        });
        cargarProductos();
      }
    } catch { toast.error("Error al guardar"); }
  };

  const abrirModalEliminar = (id: number) => {
    if (usuario.rol !== "admin") return toast.error("Solo administradores pueden eliminar");
    setProductToDelete(id);
    setShowDeleteModal(true);
  };

  const confirmarEliminacion = async () => {
    if (!productToDelete) return;
    const res = await authFetch(`/api/productos/${productToDelete}`, {
      method: "DELETE",
    });
    if (manejarErrorAuth(res.status)) {
      setShowDeleteModal(false);
      return;
    }
    if (res.ok) {
      toast.success("Eliminado");
      setShowDeleteModal(false);
      cargarProductos();
    } else {
      toast.error("No se pudo eliminar el repuesto");
    }
  };

  const exportarPDF = () => {
    const doc = new jsPDF();
    doc.text("SULLANA MOTOS PRO - REPORTE", 14, 20);
    autoTable(doc, {
      startY: 25,
      head: [['ID', 'REPUESTO', 'PRECIO', 'STOCK']],
      body: productos.map(p => [p.id, p.nombre, `S/. ${p.precio}`, p.stock]),
      headStyles: { fillColor: [234, 88, 12] }
    });
    doc.save("SULLANA MOTOS PRO - REPORTE DE INVENTARIO");
  };

  const exportarExcel = () => {
    const ws = XLSX.utils.json_to_sheet(productos);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Stock");
    XLSX.writeFile(wb, "Inventario.xlsx");
  };

  const productosFiltrados = productos.filter(p => {
    const q = busqueda.toLowerCase();
    return (
      p.nombre.toLowerCase().includes(q) ||
      (p.categoria || "").toLowerCase().includes(q) ||
      (p.compatibilidad || "").toLowerCase().includes(q)
    );
  });

  const citasPendientes = citas.filter((c) => c.estado === "pendiente").length;
  const cotizacionesPendientes = cotizaciones.filter((c) => c.estado === "pendiente").length;

  return (
    <main className="min-h-screen bg-[#0a0e17] text-white p-6 font-sans relative">
      <Toaster />

      {/* --- MODAL VENTA (CANTIDAD) --- */}
      {productoVenta && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => !vendiendo && setProductoVenta(null)}
        >
          <div
            className="bg-[#161b22] border border-gray-800 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center text-center">
              <div className="bg-orange-500/20 p-4 rounded-2xl mb-4">
                <ShoppingCart size={28} className="text-orange-500" />
              </div>
              <h3 className="text-lg font-black uppercase italic mb-1 tracking-tighter text-white">
                {productoVenta.nombre}
              </h3>
              <p className="text-[10px] text-gray-400 mb-6 uppercase font-bold tracking-widest">
                S/. {productoVenta.precio.toFixed(2)} c/u • Stock: {productoVenta.stock} UNID
              </p>

              <div className="flex items-center justify-center gap-3 mb-4 w-full">
                <button
                  type="button"
                  onClick={() => setCantidadVenta((c) => Math.max(1, c - 1))}
                  className="w-12 h-12 bg-[#0a0e17] border border-gray-800 hover:border-orange-500 rounded-2xl font-black text-xl text-white transition-all"
                >
                  −
                </button>
                <input
                  type="number"
                  min={1}
                  max={productoVenta.stock}
                  value={cantidadVenta}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (Number.isNaN(val)) setCantidadVenta(1);
                    else setCantidadVenta(Math.min(productoVenta.stock, Math.max(1, val)));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") confirmarVenta();
                    if (e.key === "Escape" && !vendiendo) setProductoVenta(null);
                  }}
                  className="w-24 h-12 bg-[#0a0e17] border border-gray-800 focus:border-orange-500 rounded-2xl text-center font-black text-lg text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCantidadVenta((c) => Math.min(productoVenta.stock, c + 1))}
                  className="w-12 h-12 bg-[#0a0e17] border border-gray-800 hover:border-orange-500 rounded-2xl font-black text-xl text-white transition-all"
                >
                  +
                </button>
              </div>

              <div className="w-full bg-[#0a0e17] border border-gray-800 rounded-2xl p-4 mb-6 flex justify-between items-center">
                <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">
                  Total a cobrar
                </span>
                <span className="text-xl font-black text-orange-500">
                  S/ {(productoVenta.precio * cantidadVenta).toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 w-full">
                <button
                  type="button"
                  disabled={vendiendo}
                  onClick={() => setProductoVenta(null)}
                  className="py-3 bg-gray-800 hover:bg-gray-700 rounded-xl font-bold text-[10px] uppercase transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={vendiendo}
                  onClick={confirmarVenta}
                  className="py-3 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 rounded-xl font-bold text-[10px] uppercase shadow-lg shadow-orange-900/30 transition-all"
                >
                  {vendiendo ? "Registrando..." : "Confirmar Venta"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL ELIMINAR --- */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#161b22] border border-gray-800 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in duration-200">
            <div className="flex flex-col items-center text-center">
              <div className="bg-red-500/20 p-4 rounded-2xl mb-4"><Trash2 size={32} className="text-red-500" /></div>
              <h3 className="text-xl font-black uppercase italic mb-2 tracking-tighter text-orange-500">¿Borrar Repuesto?</h3>
              <p className="text-[10px] text-gray-400 mb-8 uppercase font-bold tracking-widest">Esta acción es permanente</p>
              <div className="grid grid-cols-2 gap-3 w-full">
                <button onClick={() => setShowDeleteModal(false)} className="py-3 bg-gray-800 rounded-xl font-bold text-[10px] uppercase">Cancelar</button>
                <button onClick={confirmarEliminacion} className="py-3 bg-red-600 rounded-xl font-bold text-[10px] uppercase shadow-lg shadow-red-900/20">Eliminar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- HEADER --- */}
      <header className="flex justify-between items-center mb-10 bg-[#161b22] p-6 rounded-3xl border border-gray-800 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="bg-orange-600 p-3 rounded-2xl shadow-lg shadow-orange-900/40"><Bike size={24} /></div>
          <div>
            <h1 className="text-xl font-black uppercase italic tracking-tighter text-orange-500">SULLANA MOTOS PRO</h1>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
              {usuario.nombre} • <span className="text-orange-400">{usuario.rol}</span>
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={exportarPDF} className="p-2 bg-red-600/10 text-red-500 border border-red-600/20 rounded-xl hover:bg-red-600 hover:text-white transition-all"><FileText size={18}/></button>
          <button onClick={exportarExcel} className="p-2 bg-green-600/10 text-green-500 border border-green-600/20 rounded-xl hover:bg-green-600 hover:text-white transition-all"><TableIcon size={18}/></button>
          
          {/* 🚪 BOTÓN SALIR RESTAURADO */}
          <button 
            onClick={cerrarSesion} 
            className="p-2 bg-gray-800 text-gray-400 rounded-xl border border-gray-700 hover:bg-red-600 hover:text-white transition-all"
            title="Cerrar Sesión"
          >
            <LogOut size={18}/>
          </button>
        </div>
      </header>

      {/* --- KPIS DASHBOARD --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="bg-[#161b22] p-6 rounded-[2rem] border-b-4 border-blue-500 shadow-xl">
          <p className="text-[10px] font-black uppercase text-gray-400 mb-2 flex items-center gap-2"><Package size={12}/> Total Items</p>
          <p className="text-3xl font-black">{totalItems}</p>
        </div>
        <div className="bg-[#161b22] p-6 rounded-[2rem] border-b-4 border-green-500 shadow-xl">
          <p className="text-[10px] font-black uppercase text-gray-400 mb-2 flex items-center gap-2"><TableIcon size={12}/> Valor Almacén</p>
          <p className="text-3xl font-black text-green-500">S/ {valorAlmacen.toLocaleString()}</p>
        </div>
        <div className="bg-[#161b22] p-6 rounded-[2rem] border-b-4 border-yellow-500 shadow-xl">
          <p className="text-[10px] font-black uppercase text-gray-400 mb-2 flex items-center gap-2"><ShoppingCart size={12}/> Caja del Día</p>
          <p className="text-3xl font-black text-yellow-500">S/ {cajaDelDia.toFixed(2)}</p>
        </div>
        <div className="bg-[#161b22] p-6 rounded-[2rem] border-b-4 border-red-500 shadow-xl">
          <p className="text-[10px] font-black uppercase text-gray-400 mb-2 flex items-center gap-2"><AlertTriangle size={12}/> Alertas Stock</p>
          <p className="text-3xl font-black text-red-500">{alertasStock}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="space-y-6">
          <section className={`p-8 rounded-[2.5rem] border transition-all ${isEditing ? 'border-blue-500 bg-blue-900/10' : 'border-gray-800 bg-[#161b22]'}`}>
            <h3 className="text-sm font-black uppercase mb-6 flex items-center gap-2">
              {isEditing ? <Pencil size={16}/> : <Plus size={16}/>} {isEditing ? "Editar" : "Nuevo"}
            </h3>
            <div className="space-y-4">
              <input placeholder="Nombre" className="w-full bg-[#0a0e17] border border-gray-800 p-4 rounded-2xl text-xs text-white outline-none focus:border-orange-500" value={form.nombre} onChange={e=>setForm({...form, nombre: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <input type="number" placeholder="Precio" className="w-full bg-[#0a0e17] border border-gray-800 p-4 rounded-2xl text-xs text-white outline-none focus:border-orange-500" value={form.precio || ""} onChange={e=>setForm({...form, precio: parseFloat(e.target.value)})} />
                <input type="number" placeholder="Stock" className="w-full bg-[#0a0e17] border border-gray-800 p-4 rounded-2xl text-xs text-white outline-none focus:border-orange-500" value={form.stock || ""} onChange={e=>setForm({...form, stock: parseInt(e.target.value)})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <select
                  className="w-full bg-[#0a0e17] border border-gray-800 p-4 rounded-2xl text-xs text-white outline-none focus:border-orange-500"
                  value={form.categoria}
                  onChange={e => setForm({ ...form, categoria: e.target.value })}
                >
                  {CATEGORIAS.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <input
                  placeholder="Moto (ej. Pulsar, FZ)"
                  className="w-full bg-[#0a0e17] border border-gray-800 p-4 rounded-2xl text-xs text-white outline-none focus:border-orange-500"
                  value={form.compatibilidad}
                  onChange={e => setForm({ ...form, compatibilidad: e.target.value })}
                />
              </div>
              <div className="flex gap-2">
                <input placeholder="URL Imagen o sube foto →" className="w-full bg-[#0a0e17] border border-gray-800 p-4 rounded-2xl text-xs text-white outline-none focus:border-orange-500" value={form.imagenUrl} onChange={e=>setForm({...form, imagenUrl: e.target.value})} />
                <label className="shrink-0 px-4 bg-[#0a0e17] border border-gray-800 hover:border-orange-500 rounded-2xl flex items-center justify-center cursor-pointer text-orange-500 transition-all" title="Subir foto desde PC/Celular">
                  <Upload size={16} className={subiendoFoto ? "animate-bounce" : ""} />
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={subirImagen} disabled={subiendoFoto} />
                </label>
              </div>
              <button onClick={guardarProducto} className={`w-full py-4 rounded-2xl font-black uppercase text-[10px] transition-all ${isEditing ? 'bg-blue-600' : 'bg-orange-600 shadow-xl'}`}>
                {isEditing ? "Actualizar" : "Guardar en Stock"}
              </button>
              {isEditing && <button onClick={()=>{setIsEditing(false); setForm({id:0,nombre:"",precio:0,stock:0,imagenUrl:"",categoria:"General",compatibilidad:""})}} className="w-full text-xs text-gray-500 underline mt-2">Cancelar</button>}
            </div>
          </section>

          <section className="bg-[#161b22] p-6 rounded-[2.5rem] border border-gray-800 shadow-xl">
            <h3 className="text-[10px] font-black uppercase text-orange-500 mb-6 flex items-center gap-2">
              <History size={14} /> Ventas Recientes
            </h3>
            <div className="space-y-3">
              {ventasRecientes.length === 0 ? <p className="text-[10px] text-gray-600 italic text-center py-4">Sin ventas...</p> : 
                ventasRecientes.map(venta => (
                  <div key={venta.id} className="bg-[#0a0e17] p-4 rounded-2xl border border-gray-800 flex justify-between items-center transition-all hover:border-orange-500/30">
                    <div>
                      <p className="text-[10px] font-bold text-white leading-tight">{venta.nombreProducto}</p>
                      <p className="text-[9px] text-gray-500">
                        {new Date(venta.fecha).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {venta.cantidad > 1 ? ` • x${venta.cantidad}` : ""}
                      </p>
                    </div>
                    <p className="text-orange-500 font-black text-xs">S/ {Number(venta.total).toFixed(2)}</p>
                  </div>
                ))
              }
            </div>
          </section>
        </div>

        <section className="lg:col-span-3 bg-[#161b22] rounded-[2.5rem] border border-gray-800 shadow-xl overflow-hidden h-fit">
          <div className="p-8 border-b border-gray-800 flex flex-col md:flex-row justify-between items-center gap-6 bg-[#1c2128]">
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setVistaActiva("inventario")}
                className={`px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all ${
                  vistaActiva === "inventario"
                    ? "bg-orange-600 text-white shadow-lg shadow-orange-900/30"
                    : "bg-[#0a0e17] text-gray-400 border border-gray-800 hover:text-white"
                }`}
              >
                <Package size={14} /> Inventario
              </button>
              <button
                onClick={() => setVistaActiva("citas")}
                className={`px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all ${
                  vistaActiva === "citas"
                    ? "bg-orange-600 text-white shadow-lg shadow-orange-900/30"
                    : "bg-[#0a0e17] text-gray-400 border border-gray-800 hover:text-white"
                }`}
              >
                <Calendar size={14} /> Citas
                {citasPendientes > 0 && (
                  <span className="bg-white/20 text-white px-2 py-0.5 rounded-full text-[9px]">
                    {citasPendientes}
                  </span>
                )}
              </button>
              <button
                onClick={() => setVistaActiva("cotizaciones")}
                className={`px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all ${
                  vistaActiva === "cotizaciones"
                    ? "bg-orange-600 text-white shadow-lg shadow-orange-900/30"
                    : "bg-[#0a0e17] text-gray-400 border border-gray-800 hover:text-white"
                }`}
              >
                <FileText size={14} /> Cotizaciones
                {cotizacionesPendientes > 0 && (
                  <span className="bg-white/20 text-white px-2 py-0.5 rounded-full text-[9px]">
                    {cotizacionesPendientes}
                  </span>
                )}
              </button>
              {usuario.rol === "admin" && (
                <button
                  onClick={() => {
                    setVistaActiva("auditoria");
                    cargarAuditoria();
                  }}
                  className={`px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all ${
                    vistaActiva === "auditoria"
                      ? "bg-orange-600 text-white shadow-lg shadow-orange-900/30"
                      : "bg-[#0a0e17] text-gray-400 border border-gray-800 hover:text-white"
                  }`}
                >
                  <ShieldAlert size={14} /> Auditoría
                </button>
              )}
            </div>
            <div className="flex items-center gap-4">
              <button onClick={() => { cargarProductos(); cargarVentasHoy(); cargarCitas(); cargarCotizaciones(); if (usuario.rol === "admin") cargarAuditoria(); }} className="p-3 bg-[#0a0e17] rounded-xl text-gray-500 hover:text-white transition-all"><RefreshCcw size={18}/></button>
              {vistaActiva === "inventario" && (
                <div className="relative w-72">
                  <input placeholder="Buscar repuesto, categoría o moto..." className="w-full bg-[#0a0e17] border border-gray-800 p-3 pl-12 rounded-2xl text-xs text-white outline-none focus:border-orange-500" value={busqueda} onChange={e=>setBusqueda(e.target.value)} />
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600" />
                </div>
              )}
            </div>
          </div>

          {vistaActiva === "inventario" ? (
          <div className="overflow-x-auto p-4">
            <table className="w-full text-left">
              <thead className="bg-[#0a0e17] text-[10px] text-gray-500 uppercase font-black">
                <tr><th className="p-6 text-center">VISTA</th><th className="p-6">REPUESTO</th><th className="p-6">PRECIO</th><th className="p-6">STOCK</th><th className="p-6 text-center">ACCIONES</th></tr>
              </thead>
              <tbody>
                {productosFiltrados.map(p => (
                  <tr key={p.id} className="border-b border-gray-800/30 hover:bg-white/5 transition-all group font-sans">
                    <td className="p-4 text-center">
                      <div className="relative w-14 h-14 mx-auto">
                        <Image src={p.imagenUrl || "https://img.freepik.com/vector-premium/icono-neumatico-moto_43605-2070.jpg"} alt="img" fill className="object-cover rounded-2xl border-2 border-gray-800 group-hover:border-orange-500 transition-all" unoptimized />
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="font-bold text-gray-200">{p.nombre}</p>
                      <p className="text-[10px] text-gray-500 uppercase font-bold mt-0.5">
                        <span className="text-orange-400">{p.categoria || "General"}</span>
                        {p.compatibilidad ? ` • ${p.compatibilidad}` : ""}
                      </p>
                    </td>
                    <td className="p-4 text-orange-500 font-bold text-sm">S/. {p.precio.toFixed(2)}</td>
                    <td className={`p-4 font-black ${p.stock < 5 ? 'text-red-500' : 'text-green-500'}`}>{p.stock} UNID</td>
                    <td className="p-4 flex justify-center gap-3">
                      <button onClick={()=>abrirModalVenta(p)} className="p-3 bg-orange-600/20 text-orange-500 rounded-xl hover:bg-orange-600 hover:text-white transition-all shadow-lg" title="Registrar venta"><ShoppingCart size={16}/></button>
                      <button onClick={()=>prepararEdicion(p)} className="p-3 bg-blue-600/20 text-blue-400 rounded-xl hover:bg-blue-600 hover:text-white transition-all"><Pencil size={16}/></button>
                      <button onClick={()=>abrirModalEliminar(p.id)} className="p-3 bg-red-600/20 text-red-400 rounded-xl hover:bg-red-600 hover:text-white transition-all"><Trash2 size={16}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          ) : vistaActiva === "citas" ? (
          <div className="overflow-x-auto p-4">
            {citas.length === 0 ? (
              <p className="text-center text-gray-500 text-xs py-16">
                No hay citas registradas todavía. Las citas que los clientes agenden desde la web aparecerán aquí.
              </p>
            ) : (
              <table className="w-full text-left">
                <thead className="bg-[#0a0e17] text-[10px] text-gray-500 uppercase font-black">
                  <tr>
                    <th className="p-5">FECHA / HORA</th>
                    <th className="p-5">CLIENTE Y MOTO</th>
                    <th className="p-5">ESTADO</th>
                    <th className="p-5 text-center">ACCIONES</th>
                  </tr>
                </thead>
                <tbody>
                  {citas.map((c) => (
                    <tr key={c.id} className="border-b border-gray-800/30 hover:bg-white/5 transition-all">
                      <td className="p-4">
                        <p className="font-black text-white text-xs">{c.fecha}</p>
                        <p className="text-[11px] text-orange-400 font-bold">{c.hora}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-gray-200 text-sm">{c.clienteNombre}</p>
                        <p className="text-[11px] text-gray-500">{c.moto}</p>
                      </td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                          c.estado === "pendiente" ? "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30" :
                          c.estado === "confirmada" ? "bg-blue-500/15 text-blue-400 border border-blue-500/30" :
                          c.estado === "atendida" ? "bg-green-500/15 text-green-400 border border-green-500/30" :
                          "bg-red-500/15 text-red-400 border border-red-500/30"
                        }`}>
                          {c.estado}
                        </span>
                      </td>
                      <td className="p-4 flex justify-center gap-2">
                        {c.estado === "pendiente" && (
                          <button
                            onClick={() => cambiarEstadoCita(c.id, "confirmada")}
                            className="px-3 py-2 bg-blue-600/20 text-blue-400 hover:bg-blue-600 hover:text-white rounded-xl text-[10px] font-black uppercase transition-all"
                          >
                            Confirmar
                          </button>
                        )}
                        {(c.estado === "pendiente" || c.estado === "confirmada") && (
                          <button
                            onClick={() => cambiarEstadoCita(c.id, "atendida")}
                            className="p-2.5 bg-green-600/20 text-green-400 hover:bg-green-600 hover:text-white rounded-xl transition-all"
                            title="Marcar atendida"
                          >
                            <CheckCircle2 size={16} />
                          </button>
                        )}
                        {c.estado !== "cancelada" && c.estado !== "atendida" && (
                          <button
                            onClick={() => cambiarEstadoCita(c.id, "cancelada")}
                            className="p-2.5 bg-yellow-600/20 text-yellow-400 hover:bg-yellow-600 hover:text-white rounded-xl transition-all"
                            title="Cancelar cita"
                          >
                            <XCircle size={16} />
                          </button>
                        )}
                        {usuario.rol === "admin" && (
                          <button
                            onClick={() => eliminarCita(c.id)}
                            className="p-2.5 bg-red-600/20 text-red-400 hover:bg-red-600 hover:text-white rounded-xl transition-all"
                            title="Eliminar cita"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          ) : vistaActiva === "cotizaciones" ? (
          <div className="overflow-x-auto p-4">
            {cotizaciones.length === 0 ? (
              <p className="text-center text-gray-500 text-xs py-16">
                No hay cotizaciones registradas todavía. Cuando un cliente descargue una Proforma PDF o cotice por WhatsApp, aparecerá aquí.
              </p>
            ) : (
              <table className="w-full text-left">
                <thead className="bg-[#0a0e17] text-[10px] text-gray-500 uppercase font-black">
                  <tr>
                    <th className="p-5">CÓDIGO / FECHA</th>
                    <th className="p-5">TIPO Y DETALLE</th>
                    <th className="p-5">TOTAL</th>
                    <th className="p-5">ESTADO</th>
                    <th className="p-5 text-center">ACCIONES</th>
                  </tr>
                </thead>
                <tbody>
                  {cotizaciones.map((cot) => (
                    <tr key={cot.id} className="border-b border-gray-800/30 hover:bg-white/5 transition-all">
                      <td className="p-4">
                        <p className="font-black text-orange-400 text-xs">{cot.codigo}</p>
                        <p className="text-[10px] text-gray-500">
                          {new Date(cot.fecha).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" })}
                        </p>
                      </td>
                      <td className="p-4 max-w-xs">
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-black uppercase mb-1 ${
                          cot.tipo === "repuestos"
                            ? "bg-blue-500/15 text-blue-400"
                            : "bg-purple-500/15 text-purple-400"
                        }`}>
                          {cot.tipo}
                        </span>
                        <p className="text-xs text-gray-200 font-medium line-clamp-2">{cot.resumen}</p>
                      </td>
                      <td className="p-4 font-black text-white text-sm">
                        S/. {Number(cot.total).toFixed(2)}
                      </td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                          cot.estado === "pendiente" ? "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30" :
                          cot.estado === "vendida" ? "bg-green-500/15 text-green-400 border border-green-500/30" :
                          "bg-red-500/15 text-red-400 border border-red-500/30"
                        }`}>
                          {cot.estado}
                        </span>
                      </td>
                      <td className="p-4 flex justify-center gap-2">
                        {cot.estado === "pendiente" && (
                          <button
                            onClick={() => convertirCotizacionEnVenta(cot)}
                            className="px-3 py-2 bg-green-600/20 text-green-400 hover:bg-green-600 hover:text-white rounded-xl text-[10px] font-black uppercase transition-all flex items-center gap-1.5"
                            title="Descuenta stock y suma a Caja del Día"
                          >
                            <ShoppingCart size={13} /> A Venta
                          </button>
                        )}
                        {cot.estado === "pendiente" && (
                          <button
                            onClick={() => cancelarCotizacion(cot.id)}
                            className="p-2.5 bg-yellow-600/20 text-yellow-400 hover:bg-yellow-600 hover:text-white rounded-xl transition-all"
                            title="Cancelar cotización"
                          >
                            <XCircle size={16} />
                          </button>
                        )}
                        {usuario.rol === "admin" && (
                          <button
                            onClick={() => eliminarCotizacion(cot.id)}
                            className="p-2.5 bg-red-600/20 text-red-400 hover:bg-red-600 hover:text-white rounded-xl transition-all"
                            title="Eliminar cotización"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          ) : (
          <div className="overflow-x-auto p-4">
            {auditLogs.length === 0 ? (
              <p className="text-center text-gray-500 text-xs py-16">
                Todavía no hay eventos de auditoría registrados.
              </p>
            ) : (
              <table className="w-full text-left">
                <thead className="bg-[#0a0e17] text-[10px] text-gray-500 uppercase font-black">
                  <tr>
                    <th className="p-5">FECHA / HORA</th>
                    <th className="p-5">USUARIO / IP</th>
                    <th className="p-5">ACCIÓN</th>
                    <th className="p-5">DETALLE</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="border-b border-gray-800/30 hover:bg-white/5 transition-all">
                      <td className="p-4 text-[11px] text-gray-400 whitespace-nowrap">
                        {new Date(log.fecha).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "medium" })}
                      </td>
                      <td className="p-4">
                        <p className="text-xs font-bold text-white">{log.usuario}</p>
                        <p className="text-[10px] text-gray-500">{log.ip}</p>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          log.accion.includes("ELIMINADO") || log.accion.includes("FALLIDO")
                            ? "bg-red-500/15 text-red-400 border border-red-500/30"
                            : log.accion.includes("VENTA") || log.accion.includes("CONVERTIDA") || log.accion === "LOGIN_OK"
                            ? "bg-green-500/15 text-green-400 border border-green-500/30"
                            : "bg-blue-500/15 text-blue-400 border border-blue-500/30"
                        }`}>
                          {log.accion}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-gray-300">{log.detalle}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          )}
        </section>
      </div>
    </main>
  );
}