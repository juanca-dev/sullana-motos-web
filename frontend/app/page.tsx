"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { apiUrl, registrarCotizacion } from "@/lib/api";
import {
  Search,
  Wrench,
  MapPin,
  MessageCircle,
  Bike,
  Settings,
  User,
  X,
  ShoppingCart,
  ShoppingBag,
  Plus,
} from "lucide-react";
import { toast, Toaster } from "react-hot-toast"; // ✅ Agregado para las alertas
import CotizadorMantenimiento from "@/components/CotizadorMantenimiento";
import DiagnosticoFallas from "@/components/DiagnosticoFallas";
import AntesDespuesPaquetes from "@/components/AntesDespuesPaquetes";
import EstadoTallerBadge from "@/components/EstadoTallerBadge";
import MarcasAtendidas from "@/components/MarcasAtendidas";
import CarritoCotizacion, {
  type ItemCotizacion,
} from "@/components/CarritoCotizacion";

// 📞 Número único de WhatsApp del taller (formato internacional, sin +)
const TELEFONO_WHATSAPP = "51937389454";

const abrirWhatsApp = (mensaje: string) => {
  window.open(
    `https://wa.me/${TELEFONO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`,
    "_blank",
  );
};

// Fecha local de hoy en formato YYYY-MM-DD (para bloquear fechas pasadas)
const fechaHoy = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().split("T")[0];
};

interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  imagenUrl?: string;
  categoria?: string;
  compatibilidad?: string;
}

export default function LandingPage() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [categoriaActiva, setCategoriaActiva] = useState("Todas");

  // 📅 Estados para Agendamiento
  const [citaNombre, setCitaNombre] = useState("");
  const [citaMoto, setCitaMoto] = useState("");
  const [citaFecha, setCitaFecha] = useState("");
  const [citaHora, setCitaHora] = useState("13:00");
  const [enviandoCita, setEnviandoCita] = useState(false);

  // 🚨 Estado para el Modal
  const [productoSeleccionado, setProductoSeleccionado] =
    useState<Producto | null>(null);

  // 🛍️ Carrito de cotización multi-repuesto -> WhatsApp
  const [carrito, setCarrito] = useState<ItemCotizacion[]>([]);
  const [carritoAbierto, setCarritoAbierto] = useState(false);

  const totalItemsCarrito = useMemo(
    () => carrito.reduce((acc, item) => acc + item.cantidad, 0),
    [carrito]
  );

  const agregarAlCarrito = (p: Producto) => {
    if (p.stock <= 0) {
      toast.error("Producto agotado, consúltalo por WhatsApp");
      return;
    }
    setCarrito((prev) => {
      const existente = prev.find((item) => item.id === p.id);
      if (existente) {
        if (existente.cantidad >= p.stock) {
          toast.error(`Solo hay ${p.stock} unidades disponibles`);
          return prev;
        }
        return prev.map((item) =>
          item.id === p.id ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: p.id,
          nombre: p.nombre,
          precio: p.precio,
          stock: p.stock,
          imagenUrl: p.imagenUrl,
          cantidad: 1,
        },
      ];
    });
    toast.success(`${p.nombre} agregado a tu cotización`);
    setProductoSeleccionado(null);
  };

  const cambiarCantidadCarrito = (id: number, delta: number) => {
    setCarrito((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nueva = item.cantidad + delta;
          if (nueva > item.stock) {
            toast.error(`Stock máximo: ${item.stock} unidades`);
            return item;
          }
          return { ...item, cantidad: nueva };
        })
        .filter((item) => item.cantidad > 0)
    );
  };

  const eliminarDelCarrito = (id: number) => {
    setCarrito((prev) => prev.filter((item) => item.id !== id));
  };

  const enviarCarritoWhatsApp = async () => {
    if (carrito.length === 0) return;
    const total = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
    const resumen = carrito.map((i) => `${i.cantidad}x ${i.nombre}`).join(", ");
    const detalleJson = JSON.stringify(
      carrito.map((i) => ({
        productoId: i.id,
        nombre: i.nombre,
        cantidad: i.cantidad,
        precioUnitario: i.precio,
      }))
    );

    const codigoReal = await registrarCotizacion({
      tipo: "repuestos",
      resumen,
      detalleJson,
      total,
    });
    const lineaCodigo = codigoReal ? `\n🔖 *Código:* ${codigoReal}\n` : "\n";

    const lista = carrito
      .map(
        (item) =>
          `• ${item.cantidad}x ${item.nombre} — S/. ${(item.precio * item.cantidad).toFixed(2)}`
      )
      .join("\n");

    abrirWhatsApp(
      `🛍️ *COTIZACIÓN DE REPUESTOS*\n\nHola Sullana Motos, deseo cotizar y consultar disponibilidad de estos productos:${lineaCodigo}\n${lista}\n\n💰 *Total estimado:* S/. ${total.toFixed(2)}\n\n¿Tienen todo disponible para recoger o envío?`
    );
  };

  const irAlCotizador = () => {
    document.getElementById("cotizador")?.scrollIntoView({ behavior: "smooth" });
  };

  const pasarCotizacionACita = (resumenMoto: string) => {
    setCitaMoto(resumenMoto);
    document.getElementById("agendar")?.scrollIntoView({ behavior: "smooth", block: "center" });
    toast.success("Servicio cargado en la agenda. Elige tu fecha y hora.");
  };

  const buscadorRef = useRef<HTMLInputElement | null>(null);

  const irAlCatalogo = () => {
    const el = document.getElementById("catalogo");
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => buscadorRef.current?.focus({ preventScroll: true }), 450);
  };

  useEffect(() => {
    const cargarProductos = async () => {
      try {
        const res = await fetch(apiUrl("/api/productos"));
        const data = await res.json();
        setProductos(data);
      } catch {
        console.error("Error conectando con la API");
      }
    };
    cargarProductos();
  }, []);

  // ⌨️ Cerrar el modal con la tecla Escape
  useEffect(() => {
    if (!productoSeleccionado) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProductoSeleccionado(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [productoSeleccionado]);

  const categorias = useMemo(() => {
    const set = new Set<string>();
    productos.forEach((p) => {
      if (p.categoria && p.categoria.trim()) set.add(p.categoria.trim());
    });
    return ["Todas", ...Array.from(set).sort()];
  }, [productos]);

  const resultados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (q === "" && categoriaActiva === "Todas") return productos.slice(0, 8);
    return productos
      .filter((p) => {
        const matchCat =
          categoriaActiva === "Todas" ||
          (p.categoria || "General").toLowerCase() === categoriaActiva.toLowerCase();
        if (!matchCat) return false;
        if (q === "") return true;
        return (
          p.nombre.toLowerCase().includes(q) ||
          (p.categoria || "").toLowerCase().includes(q) ||
          (p.compatibilidad || "").toLowerCase().includes(q)
        );
      })
      .slice(0, 8);
  }, [busqueda, categoriaActiva, productos]);

  // 📲 Consultar Repuesto por WhatsApp
  const consultarWhatsApp = (p: Producto) => {
    abrirWhatsApp(
      `🏍️ *CONSULTA DE REPUESTO*\n\nHola Sullana Motos, me interesa este producto:\n\n🔩 *Producto:* ${p.nombre}\n💰 *Precio web:* S/. ${p.precio}\n\n¿Está disponible? ¿Hacen envíos o puedo recogerlo en tienda?`,
    );
  };

  const abrirMapa = () => {
    // 📍 Reemplaza con tu ubicación real o nombre de negocio en Google Maps
    const direccion = encodeURIComponent("Sullana, Piura, Peru");
    window.open(
      `https://www.google.com/maps/search/?api=1&query=${direccion}`,
      "_blank",
    );
  };

  const enviarMensajeGeneral = () => {
    abrirWhatsApp(
      "Hola Sullana Motos, estoy viendo su página web y me gustaría hacer una consulta.",
    );
  };

  // 🔧 Agendar Cita: guarda en MariaDB y abre WhatsApp con el ticket
  const agendarCitaWhatsApp = async () => {
    if (!citaFecha) {
      toast.error("Por favor, selecciona una fecha");
      return;
    }
    if (citaFecha < fechaHoy()) {
      toast.error("No puedes agendar en una fecha pasada");
      return;
    }

    setEnviandoCita(true);
    try {
      const res = await fetch(apiUrl("/api/citas"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clienteNombre: citaNombre.trim() || "Cliente Web",
          moto: citaMoto.trim() || "No especificada",
          fecha: citaFecha,
          hora: citaHora,
        }),
      });

      if (res.status === 409) {
        const msg = await res.text();
        toast.error(msg || "Ese horario ya está reservado, elige otra hora.");
        return;
      }

      if (res.ok) {
        toast.success("¡Cita registrada! Abriendo WhatsApp para confirmar...");
      }
    } catch {
      // Si el backend no responde, igual permitimos enviar el mensaje por WhatsApp
    } finally {
      setEnviandoCita(false);
    }

    const detalleCliente = citaNombre.trim() ? `\n👤 *Cliente:* ${citaNombre.trim()}` : "";
    const detalleMoto = citaMoto.trim() ? `\n🏍️ *Moto:* ${citaMoto.trim()}` : "";

    abrirWhatsApp(
      `🔧 *SOLICITUD DE MANTENIMIENTO*\n\nHola Sullana Motos, deseo separar una cita para mi moto:${detalleCliente}${detalleMoto}\n📅 *Fecha:* ${citaFecha}\n⏰ *Hora:* ${citaHora}\n\n¿Me podrían confirmar si tienen espacio disponible?`,
    );
  };

  return (
    <main className="min-h-screen bg-[#0a0e17] text-white font-sans selection:bg-orange-500 relative">
      <Toaster />

      {/* 1. MODAL POPUP */}
      {productoSeleccionado && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-all duration-500"
          onClick={() => setProductoSeleccionado(null)}
        >
          <div
            className="bg-[#1c212e] border border-white/10 w-full max-w-2xl rounded-[3rem] overflow-hidden shadow-2xl animate-modal relative flex flex-col md:flex-row"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setProductoSeleccionado(null)}
              className="absolute top-5 right-5 z-50 bg-white/5 hover:bg-orange-600 p-2 rounded-full text-white/50 hover:text-white transition-all border border-white/10"
            >
              <X size={20} />
            </button>

            <div className="relative w-full md:w-1/2 h-72 md:h-[450px] bg-black">
              <Image
                src={
                  productoSeleccionado.imagenUrl ||
                  "https://img.freepik.com/vector-premium/icono-neumatico-moto_43605-2070.jpg"
                }
                alt={productoSeleccionado.nombre}
                fill
                className="object-cover"
                unoptimized
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1c212e] via-transparent to-transparent"></div>
            </div>

            <div className="p-10 md:w-1/2 flex flex-col justify-center">
              <span className="text-orange-500 font-black text-[9px] tracking-[0.4em] uppercase mb-2 block">
                Sullana Motos Pro • {productoSeleccionado.categoria || "General"}
              </span>
              <h3 className="text-3xl font-black uppercase italic leading-[0.9] mb-3 text-white tracking-tighter">
                {productoSeleccionado.nombre}
              </h3>
              {productoSeleccionado.compatibilidad && (
                <p className="text-xs text-gray-400 mb-4">
                  <span className="font-bold text-gray-300">Compatible:</span>{" "}
                  {productoSeleccionado.compatibilidad}
                </p>
              )}
              <div className="flex items-baseline gap-2 mb-4">
                <span className="text-4xl font-black text-white">
                  S/. {productoSeleccionado.precio}
                </span>
              </div>
              <div className="mb-8">
                {productoSeleccionado.stock > 5 ? (
                  <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-green-400 bg-green-500/10 border border-green-500/20 px-3 py-1.5 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-green-400" /> En stock
                  </span>
                ) : productoSeleccionado.stock > 0 ? (
                  <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-3 py-1.5 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
                    ¡Últimas {productoSeleccionado.stock} unidades!
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-red-400" /> Agotado · Consulta reposición
                  </span>
                )}
              </div>
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => agregarAlCarrito(productoSeleccionado)}
                  className="w-full bg-orange-600 hover:bg-orange-500 text-white py-4 rounded-2xl font-black uppercase text-[11px] tracking-[0.2em] flex items-center justify-center gap-2 transition-all shadow-xl shadow-orange-900/40 cursor-pointer"
                >
                  <Plus size={18} /> Agregar a mi cotización
                </button>
                <button
                  type="button"
                  onClick={() => consultarWhatsApp(productoSeleccionado)}
                  className="w-full bg-white/5 hover:bg-green-600 border border-white/10 text-gray-200 hover:text-white py-3.5 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <MessageCircle size={16} /> Consultar solo este por WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HEADER */}
      <header className="border-b border-gray-800 bg-[#0a0e17]">
        <nav className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-orange-600 p-2 rounded-xl group-hover:scale-110 transition-transform">
              <Bike size={20} className="text-white" />
            </div>
            <span className="text-lg font-black uppercase tracking-tighter italic">
              Sullana Motos
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <EstadoTallerBadge />
            <button
              type="button"
              onClick={() => setCarritoAbierto(true)}
              className="relative flex items-center gap-2 bg-[#1a1f2e] hover:bg-orange-600/20 border border-gray-800 hover:border-orange-500/50 px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider text-gray-200 transition-all cursor-pointer"
            >
              <ShoppingBag size={16} className="text-orange-500" />
              <span className="hidden sm:inline">Cotización</span>
              {totalItemsCarrito > 0 && (
                <span className="bg-orange-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                  {totalItemsCarrito}
                </span>
              )}
            </button>
            <Link
              href="/login"
              className="text-gray-400 hover:text-white transition-all hover:scale-110"
              title="Acceso Staff"
            >
              <User size={22} />
            </Link>
          </div>
        </nav>
      </header>

      {/* HERO SECTION */}
      <section className="relative bg-black h-[550px] flex items-center overflow-hidden text-white">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1558981806-ec527fa84c39?q=80&w=2000')] bg-cover bg-center opacity-40"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0e17] via-[#0a0e17]/80 to-transparent z-10"></div>
        <div className="max-w-7xl mx-auto px-6 w-full relative z-20">
          <div className="max-w-xl">
            <h1 className="text-7xl font-black leading-[0.85] mb-4 uppercase tracking-tighter italic">
              SULLANA <br /> <span className="text-orange-500">MOTOS</span>
            </h1>
            <h2 className="text-xl font-bold mb-6 uppercase tracking-tight">
              TU TALLER Y REPUESTOS EN SULLANA
            </h2>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={irAlCatalogo}
                className="bg-orange-600 hover:bg-orange-500 text-white px-8 py-4 rounded-full font-black uppercase text-xs tracking-widest transition-all cursor-pointer"
              >
                Ver Catálogo Online
              </button>
              <button
                type="button"
                onClick={irAlCotizador}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/15 text-white px-8 py-4 rounded-full font-black uppercase text-xs tracking-widest transition-all cursor-pointer"
              >
                Cotizar Mantenimiento
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* BLOQUE DE TARJETAS */}
      <section className="max-w-7xl mx-auto px-6 -mt-20 relative z-30 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Tarjeta 1: Catálogo */}
          <div
            id="catalogo"
            className="bg-[#1a1f2e] p-8 rounded-[2.5rem] border border-gray-800 shadow-2xl flex flex-col gap-6 scroll-mt-24"
          >
            <div className="flex items-center gap-4">
              <div className="bg-orange-950/50 p-3 rounded-2xl border border-orange-800/30">
                <Search size={24} className="text-orange-500" />
              </div>
              <h3 className="text-sm font-black uppercase tracking-tight leading-tight text-white">
                Catálogo de <br /> Repuestos
              </h3>
            </div>
            <div className="relative">
              <input
                ref={buscadorRef}
                type="text"
                placeholder="Buscar repuesto o modelo de moto..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full bg-[#0a0e17] border border-gray-800 p-4 pl-12 rounded-2xl text-xs outline-none focus:border-orange-500 transition-all text-white"
              />
              <Search
                size={16}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600"
              />
            </div>
            {categorias.length > 2 && (
              <div className="flex flex-wrap gap-1.5">
                {categorias.slice(0, 6).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoriaActiva(cat)}
                    className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider transition-all ${
                      categoriaActiva === cat
                        ? "bg-orange-600 text-white"
                        : "bg-[#0a0e17] text-gray-400 border border-gray-800 hover:border-orange-500/50"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
            <div className="grid grid-cols-4 gap-3 min-h-[140px]">
              {resultados.length > 0
                ? resultados.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => setProductoSeleccionado(p)}
                      className="bg-[#0a0e17] border border-gray-800 rounded-xl overflow-hidden aspect-square flex items-center justify-center hover:border-orange-500 transition-all relative group cursor-pointer"
                    >
                      <Image
                        src={
                          p.imagenUrl ||
                          "https://img.freepik.com/vector-premium/icono-neumatico-moto_43605-2070.jpg"
                        }
                        alt={p.nombre}
                        fill
                        className="object-cover opacity-70 group-hover:opacity-100 transition-opacity"
                        unoptimized
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity z-10">
                        <ShoppingCart size={16} className="text-orange-500" />
                      </div>
                    </div>
                  ))
                : [1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <div
                      key={i}
                      className="bg-[#0a0e17] border border-gray-800 rounded-xl p-3 flex items-center justify-center opacity-40"
                    >
                      <Settings size={18} className="text-gray-700" />
                    </div>
                  ))}
            </div>
          </div>

          {/* Tarjeta 2: Agendar Mantenimiento (CORREGIDA) */}
          <div
            id="agendar"
            className="bg-[#1a1f2e] p-8 rounded-[2.5rem] border border-gray-800 shadow-2xl flex flex-col gap-6 scroll-mt-24"
          >
            <div className="flex items-center gap-4">
              <div className="bg-orange-950/50 p-3 rounded-2xl border border-orange-800/30">
                <Wrench size={24} className="text-orange-500" />
              </div>
              <h3 className="text-sm font-black uppercase tracking-tight leading-tight text-white">
                Agendar <br /> Mantenimiento
              </h3>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Tu nombre"
                  value={citaNombre}
                  onChange={(e) => setCitaNombre(e.target.value)}
                  className="w-full bg-[#0a0e17] border border-gray-800 p-3.5 rounded-2xl text-xs text-white outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  placeholder="Moto (ej. Pulsar 180)"
                  value={citaMoto}
                  onChange={(e) => setCitaMoto(e.target.value)}
                  className="w-full bg-[#0a0e17] border border-gray-800 p-3.5 rounded-2xl text-xs text-white outline-none focus:border-orange-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gray-600 uppercase ml-2">
                    Fecha
                  </label>
                  <input
                    type="date"
                    min={fechaHoy()}
                    value={citaFecha}
                    onChange={(e) => setCitaFecha(e.target.value)}
                    className="w-full bg-[#0a0e17] border border-gray-800 p-3.5 rounded-2xl text-xs text-white outline-none focus:border-orange-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gray-600 uppercase ml-2">
                    Hora
                  </label>
                  <input
                    type="time"
                    value={citaHora}
                    onChange={(e) => setCitaHora(e.target.value)}
                    className="w-full bg-[#0a0e17] border border-gray-800 p-3.5 rounded-2xl text-xs text-white outline-none focus:border-orange-500"
                  />
                </div>
              </div>
              <button
                onClick={agendarCitaWhatsApp}
                disabled={enviandoCita}
                className="w-full bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all shadow-lg shadow-orange-900/20"
              >
                {enviandoCita ? "Registrando cita..." : "Agendar Cita"}
              </button>
            </div>
          </div>

          {/* Tarjeta 3: Ubicación */}
          {/* Tarjeta 3: Ubicación y Contacto (FINALIZADA) */}
          {/* Tarjeta 3: Ubicación y Contacto (MAPA REAL SULLANA) */}
          <div className="bg-[#1a1f2e] p-8 rounded-[2.5rem] border border-gray-800 shadow-2xl flex flex-col gap-6">
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-4">
                <div className="bg-orange-950/50 p-3 rounded-2xl border border-orange-800/30">
                  <MapPin size={24} className="text-orange-500" />
                </div>
                <h3 className="text-sm font-black uppercase tracking-tight leading-tight">
                  Ubicación y <br /> Contacto
                </h3>
              </div>
              <button onClick={enviarMensajeGeneral} className="hover:scale-110 transition-transform">
                <MessageCircle size={28} className="text-green-500 animate-bounce" />
              </button>
            </div>

            {/* Contenedor del Mapa con Filtro Dark Mode */}
            <div className="relative w-full h-44 rounded-3xl overflow-hidden border border-gray-800 group shadow-inner bg-black">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d53416.10333250754!2d-80.73421932311459!3d-4.9142233177371!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x9035fbc9c0351851%3A0xdcd0321c3322ccb2!2sSullana!5e1!3m2!1ses!2spe!4v1774942864422!5m2!1ses!2spe"
                width="100%"
                height="100%"
                style={{ 
                  border: 0, 
                  filter: 'grayscale(100%) invert(92%) contrast(83%) brightness(95%) hue-rotate(180deg)' 
                }}
                allowFullScreen={true}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="opacity-60 group-hover:opacity-100 transition-opacity duration-700 ease-in-out"
              ></iframe>
              {/* Overlay para suavizar el scroll sobre el mapa */}
              <div className="absolute inset-0 pointer-events-none ring-1 ring-inset ring-white/5 rounded-3xl"></div>
            </div>

            <button 
              onClick={enviarMensajeGeneral}
              className="w-full bg-orange-600 hover:bg-orange-500 text-white py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all shadow-lg shadow-orange-900/20 active:scale-95"
            >
              Enviar Mensaje
            </button>
          </div>
        </div>
      </section>

      {/* MARCAS QUE ATENDEMOS */}
      <MarcasAtendidas />

      {/* COTIZADOR INTERACTIVO DE MANTENIMIENTO */}
      <CotizadorMantenimiento
        onEnviarWhatsApp={abrirWhatsApp}
        onAgendarConResumen={pasarCotizacionACita}
      />

      {/* DIAGNÓSTICO RÁPIDO DE FALLAS (CONECTADO AL STOCK REAL) */}
      <DiagnosticoFallas
        productos={productos}
        onVerProducto={(p) => setProductoSeleccionado(p)}
        onAgregarCarrito={agregarAlCarrito}
        onAgendarFalla={pasarCotizacionACita}
        onEnviarWhatsApp={abrirWhatsApp}
      />

      {/* COMPARADOR ANTES Y DESPUÉS + PAQUETES DEL TALLER */}
      <AntesDespuesPaquetes
        onReservarPaquete={pasarCotizacionACita}
        onEnviarWhatsApp={abrirWhatsApp}
      />

      {/* DRAWER: CARRITO DE COTIZACIÓN MULTI-REPUESTO */}
      <CarritoCotizacion
        abierto={carritoAbierto}
        items={carrito}
        onCerrar={() => setCarritoAbierto(false)}
        onCambiarCantidad={cambiarCantidadCarrito}
        onEliminar={eliminarDelCarrito}
        onVaciar={() => setCarrito([])}
        onEnviarWhatsApp={enviarCarritoWhatsApp}
      />

      {/* BOTÓN FLOTANTE DE WHATSAPP */}
      <button
        onClick={enviarMensajeGeneral}
        aria-label="Escríbenos por WhatsApp"
        className="group fixed bottom-6 right-6 z-[90] flex items-center gap-3"
      >
        <span className="hidden md:block opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 bg-[#1a1f2e] border border-gray-800 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-full shadow-xl">
          ¿Dudas? Escríbenos
        </span>
        <span className="relative flex items-center justify-center">
          <span className="absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-40 animate-ping" />
          <span className="relative bg-green-500 hover:bg-green-400 p-4 rounded-full shadow-2xl shadow-green-900/50 transition-all group-hover:scale-110 active:scale-95">
            <MessageCircle size={28} className="text-white" />
          </span>
        </span>
      </button>

      <footer className="py-10 border-t border-gray-900 text-center">
        <p className="text-[9px] text-gray-700 font-bold uppercase tracking-[0.6em]">
          Sullana Motos © 2026
        </p>
      </footer>
    </main>
  );
}
