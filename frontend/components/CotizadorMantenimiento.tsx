"use client";

import { useMemo, useState } from "react";
import {
  Wrench,
  Clock,
  Check,
  MessageCircle,
  Calendar,
  Sparkles,
  Bike,
  FileDown,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { descargarProformaMantenimiento } from "@/lib/proformaPdf";
import { registrarCotizacion } from "@/lib/api";

interface TipoMoto {
  id: string;
  nombre: string;
  detalle: string;
  factor: number;
}

interface ServicioTaller {
  id: string;
  nombre: string;
  detalle: string;
  precioBase: number;
  minutos: number;
}

const TIPOS_MOTO: TipoMoto[] = [
  { id: "urbana", nombre: "Urbana / Pistera", detalle: "125cc – 250cc", factor: 1.0 },
  { id: "mototaxi", nombre: "Mototaxi / Carga", detalle: "Bajaj, Wanxin, etc.", factor: 1.15 },
  { id: "scooter", nombre: "Scooter / Automática", detalle: "Transmisión CVT", factor: 1.05 },
  { id: "enduro", nombre: "Todo Terreno", detalle: "Cross / Doble propósito", factor: 1.2 },
];

const SERVICIOS: ServicioTaller[] = [
  {
    id: "aceite",
    nombre: "Cambio de Aceite + Revisión",
    detalle: "Drenaje, limpieza de filtro y chequeo de niveles",
    precioBase: 35,
    minutos: 25,
  },
  {
    id: "frenos",
    nombre: "Mantenimiento de Frenos",
    detalle: "Regulación, limpieza de caliper/zapatas y líquido",
    precioBase: 40,
    minutos: 35,
  },
  {
    id: "arrastre",
    nombre: "Kit de Arrastre / Cadena",
    detalle: "Tensado, lubricación o cambio de piñón y catalina",
    precioBase: 45,
    minutos: 40,
  },
  {
    id: "afinamiento",
    nombre: "Afinamiento Completo Pro",
    detalle: "Carburador/inyector, bujía, válvulas y filtros",
    precioBase: 85,
    minutos: 75,
  },
  {
    id: "electrico",
    nombre: "Sistema Eléctrico y Luces",
    detalle: "Diagnóstico de batería, carga y luces LED",
    precioBase: 50,
    minutos: 45,
  },
  {
    id: "lavado",
    nombre: "Lavado + Engrase Pro",
    detalle: "Desengrasado profundo y lubricación de cables",
    precioBase: 25,
    minutos: 25,
  },
];

interface Props {
  onEnviarWhatsApp: (mensaje: string) => void;
  onAgendarConResumen: (resumenMoto: string) => void;
}

function formatearTiempo(minutos: number): string {
  if (minutos === 0) return "0 min";
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

export default function CotizadorMantenimiento({
  onEnviarWhatsApp,
  onAgendarConResumen,
}: Props) {
  const [tipoId, setTipoId] = useState<string>("urbana");
  const [seleccionados, setSeleccionados] = useState<string[]>(["aceite", "frenos"]);

  const tipoActual = useMemo(
    () => TIPOS_MOTO.find((t) => t.id === tipoId) ?? TIPOS_MOTO[0],
    [tipoId]
  );

  const toggleServicio = (id: string) => {
    setSeleccionados((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const { items, totalEstimado, minutosTotales } = useMemo(() => {
    const lista = SERVICIOS.filter((s) => seleccionados.includes(s.id)).map((s) => ({
      ...s,
      precioAjustado: Math.round((s.precioBase * tipoActual.factor) / 5) * 5,
    }));
    return {
      items: lista,
      totalEstimado: lista.reduce((acc, s) => acc + s.precioAjustado, 0),
      minutosTotales: lista.reduce((acc, s) => acc + s.minutos, 0),
    };
  }, [seleccionados, tipoActual]);

  const guardarEnBd = async () => {
    const resumen = `${tipoActual.nombre}: ${items.map((s) => s.nombre).join(", ")}`;
    const detalleJson = JSON.stringify({
      tipoMoto: tipoActual.nombre,
      tiempoAprox: formatearTiempo(minutosTotales),
      servicios: items.map((s) => ({
        nombre: s.nombre,
        precio: s.precioAjustado,
      })),
    });
    return registrarCotizacion({
      tipo: "mantenimiento",
      resumen,
      detalleJson,
      total: totalEstimado,
    });
  };

  const enviarCotizacion = async () => {
    if (items.length === 0) {
      toast.error("Selecciona al menos un servicio para cotizar");
      return;
    }
    const codigoReal = await guardarEnBd();
    const lineaCodigo = codigoReal ? `\n🔖 *Código:* ${codigoReal}` : "";
    const detalle = items
      .map((s) => `• ${s.nombre} (~S/. ${s.precioAjustado})`)
      .join("\n");

    onEnviarWhatsApp(
      `🛠️ *COTIZACIÓN DE MANTENIMIENTO*\n\nHola Sullana Motos, armé esta cotización en su web:${lineaCodigo}\n🏍️ *Tipo de moto:* ${tipoActual.nombre}\n📋 *Servicios:*\n${detalle}\n\n💰 *Estimado web:* S/. ${totalEstimado.toFixed(2)}\n⏱️ *Tiempo aprox.:* ${formatearTiempo(minutosTotales)}\n\n¿Me confirman disponibilidad y precio final?`
    );
  };

  const descargarPdf = async () => {
    if (items.length === 0) {
      toast.error("Selecciona al menos un servicio para generar la proforma");
      return;
    }
    const codigoReal = await guardarEnBd();
    const cod = descargarProformaMantenimiento({
      tipoMoto: tipoActual.nombre,
      tiempoAprox: formatearTiempo(minutosTotales),
      servicios: items,
      totalEstimado,
      codigo: codigoReal,
    });
    toast.success(`Proforma ${cod} guardada y descargada en PDF`);
  };

  const agendarEsteServicio = () => {
    if (items.length === 0) {
      toast.error("Selecciona al menos un servicio primero");
      return;
    }
    const resumen = `${tipoActual.nombre} (${items.map((i) => i.nombre.split(" ")[0]).join(", ")})`;
    onAgendarConResumen(resumen);
  };

  return (
    <section
      id="cotizador"
      className="max-w-7xl mx-auto px-6 pb-20 scroll-mt-24"
    >
      <div className="bg-[#1a1f2e] border border-gray-800 rounded-[2.5rem] p-8 md:p-10 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-2 text-orange-500 text-[10px] font-black uppercase tracking-[0.3em] mb-2">
              <Sparkles size={14} /> Cotizador en tiempo real
            </span>
            <h2 className="text-2xl md:text-4xl font-black uppercase italic tracking-tighter text-white">
              Calcula tu <span className="text-orange-500">Mantenimiento</span>
            </h2>
          </div>
          <p className="text-xs text-gray-400 max-w-md">
            Elige el tipo de moto y marca los trabajos que necesitas. Obtén un estimado al instante y envíalo directo al taller.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Columna izquierda: Tipo de moto + Servicios */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3 flex items-center gap-2">
                <Bike size={14} className="text-orange-500" /> 1. Tipo de moto
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {TIPOS_MOTO.map((tipo) => {
                  const activo = tipo.id === tipoId;
                  return (
                    <button
                      key={tipo.id}
                      type="button"
                      onClick={() => setTipoId(tipo.id)}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        activo
                          ? "bg-orange-600/15 border-orange-500 text-white shadow-lg shadow-orange-950/30"
                          : "bg-[#0a0e17] border-gray-800 text-gray-400 hover:border-gray-700 hover:text-white"
                      }`}
                    >
                      <p className="text-xs font-black uppercase tracking-tight leading-tight">
                        {tipo.nombre}
                      </p>
                      <p className="text-[10px] text-gray-500 mt-1">{tipo.detalle}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3 flex items-center gap-2">
                <Wrench size={14} className="text-orange-500" /> 2. Servicios a realizar
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SERVICIOS.map((servicio) => {
                  const activo = seleccionados.includes(servicio.id);
                  const precio =
                    Math.round((servicio.precioBase * tipoActual.factor) / 5) * 5;
                  return (
                    <button
                      key={servicio.id}
                      type="button"
                      onClick={() => toggleServicio(servicio.id)}
                      className={`p-4 rounded-2xl border text-left transition-all flex items-start justify-between gap-3 cursor-pointer ${
                        activo
                          ? "bg-orange-600/10 border-orange-500/80"
                          : "bg-[#0a0e17] border-gray-800 hover:border-gray-700"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-all ${
                            activo
                              ? "bg-orange-600 border-orange-500 text-white"
                              : "border-gray-700 bg-transparent"
                          }`}
                        >
                          {activo && <Check size={12} strokeWidth={3} />}
                        </span>
                        <div>
                          <p className="text-xs font-black text-white leading-tight">
                            {servicio.nombre}
                          </p>
                          <p className="text-[10px] text-gray-500 mt-1 leading-snug">
                            {servicio.detalle}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-black text-orange-400">
                          S/. {precio}
                        </p>
                        <p className="text-[9px] text-gray-500 mt-0.5">
                          {servicio.minutos}m
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Columna derecha: Resumen en vivo */}
          <div className="bg-[#0a0e17] border border-gray-800 rounded-3xl p-6 flex flex-col justify-between gap-6">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-orange-500 mb-4">
                Resumen de tu servicio
              </p>

              <div className="space-y-2.5 min-h-[120px]">
                {items.length === 0 ? (
                  <p className="text-xs text-gray-500 italic py-6 text-center">
                    Marca uno o más servicios para calcular tu presupuesto.
                  </p>
                ) : (
                  items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-xs border-b border-gray-800/60 pb-2"
                    >
                      <span className="text-gray-300 font-medium">{item.nombre}</span>
                      <span className="text-white font-black">
                        S/. {item.precioAjustado}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-[#1a1f2e] rounded-2xl p-4 border border-gray-800 space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span className="flex items-center gap-1.5">
                    <Clock size={14} className="text-orange-500" /> Tiempo estimado
                  </span>
                  <span className="font-bold text-white">
                    ~{formatearTiempo(minutosTotales)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between pt-2 border-t border-gray-800">
                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                    Total estimado
                  </span>
                  <span className="text-3xl font-black text-orange-500">
                    S/. {totalEstimado}
                  </span>
                </div>
                <p className="text-[9px] text-gray-500">
                  * Referencial en mano de obra. Repuestos adicionales se confirman en taller.
                </p>
              </div>

              <button
                type="button"
                onClick={enviarCotizacion}
                className="w-full bg-orange-600 hover:bg-orange-500 text-white py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg shadow-orange-900/30 cursor-pointer"
              >
                <MessageCircle size={16} /> Cotizar por WhatsApp
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={descargarPdf}
                  className="w-full bg-white/5 hover:bg-orange-600/20 border border-gray-800 hover:border-orange-500/50 text-gray-300 hover:text-orange-400 py-3.5 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <FileDown size={14} /> Proforma PDF
                </button>
                <button
                  type="button"
                  onClick={agendarEsteServicio}
                  className="w-full bg-white/5 hover:bg-white/10 border border-gray-800 text-gray-300 hover:text-white py-3.5 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Calendar size={14} /> Agendar Cita
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
