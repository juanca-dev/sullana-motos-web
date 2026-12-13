"use client";

import { useState } from "react";
import {
  Check,
  Sparkles,
  SlidersHorizontal,
  Calendar,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";

interface CasoTaller {
  id: string;
  titulo: string;
  descripcion: string;
  imagenAntes: string;
  imagenDespues: string;
  etiquetaAntes: string;
  etiquetaDespues: string;
}

// Reemplaza estas imágenes con fotos reales de tu taller cuando gustes
const CASOS_TALLER: CasoTaller[] = [
  {
    id: "afinamiento",
    titulo: "Afinamiento & Restauración",
    descripcion: "Limpieza profunda de motor, carburación, cambio de aceite y detallado completo.",
    imagenAntes:
      "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=1200",
    imagenDespues:
      "https://images.unsplash.com/photo-1558981806-ec527fa84c39?q=80&w=1200",
    etiquetaAntes: "Antes • Ingreso a taller",
    etiquetaDespues: "Después • Entrega PRO",
  },
  {
    id: "luces-led",
    titulo: "Upgrade Eléctrico & LED",
    descripcion: "Instalación de faro LED de alta potencia, direccionales secuenciales y revisión de carga.",
    imagenAntes:
      "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?q=80&w=1200",
    imagenDespues:
      "https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?q=80&w=1200",
    etiquetaAntes: "Antes • Halógeno original",
    etiquetaDespues: "Después • Kit LED PRO",
  },
];

interface Paquete {
  id: string;
  nombre: string;
  precio: number;
  destacado?: boolean;
  tiempo: string;
  incluye: string[];
}

const PAQUETES: Paquete[] = [
  {
    id: "basico",
    nombre: "Mantenimiento Básico",
    precio: 45,
    tiempo: "35 min",
    incluye: [
      "Cambio de aceite (mano de obra)",
      "Tensado y lubricación de cadena",
      "Regulación de frenos y embrague",
      "Calibración de presión de llantas",
    ],
  },
  {
    id: "full-pro",
    nombre: "Full Afinamiento PRO",
    precio: 95,
    destacado: true,
    tiempo: "1 h 30 min",
    incluye: [
      "Todo lo del Mantenimiento Básico",
      "Limpieza de carburador o inyector",
      "Calibración de válvulas y bujía",
      "Revisión de batería y sistema de carga",
      "Lavado desengrasante + siliconado",
    ],
  },
  {
    id: "pre-viaje",
    nombre: "Revisión Pre-Viaje",
    precio: 65,
    tiempo: "50 min",
    incluye: [
      "Inspección completa de frenos y discos",
      "Chequeo de kit de arrastre y rodajes",
      "Prueba de luces LED y direccionales",
      "Revisión de suspensión y niveles",
    ],
  },
];

interface Props {
  onReservarPaquete: (resumen: string) => void;
  onEnviarWhatsApp: (mensaje: string) => void;
}

export default function AntesDespuesPaquetes({
  onReservarPaquete,
  onEnviarWhatsApp,
}: Props) {
  const [casoIndex, setCasoIndex] = useState(0);
  const [posicion, setPosicion] = useState(52);

  const caso = CASOS_TALLER[casoIndex];

  const consultarPaquete = (paq: Paquete) => {
    onEnviarWhatsApp(
      `🏆 *RESERVA DE PAQUETE*\n\nHola Sullana Motos, me interesa el paquete *${paq.nombre}* (S/. ${paq.precio}).\n\n¿Qué horarios tienen disponibles hoy o mañana?`
    );
  };

  return (
    <section
      id="paquetes"
      className="max-w-7xl mx-auto px-6 pb-20 space-y-12 scroll-mt-24"
    >
      {/* 1. COMPARADOR ANTES Y DESPUÉS */}
      <div className="bg-[#1a1f2e] border border-gray-800 rounded-[2.5rem] p-8 md:p-10 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-2 text-orange-500 text-[10px] font-black uppercase tracking-[0.3em] mb-2">
              <SlidersHorizontal size={14} /> Resultados del Taller
            </span>
            <h2 className="text-2xl md:text-4xl font-black uppercase italic tracking-tighter text-white">
              Antes y <span className="text-orange-500">Después</span>
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {CASOS_TALLER.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCasoIndex(idx);
                  setPosicion(52);
                }}
                className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  idx === casoIndex
                    ? "bg-orange-600 text-white shadow-lg shadow-orange-900/30"
                    : "bg-[#0a0e17] text-gray-400 border border-gray-800 hover:text-white"
                }`}
              >
                {c.titulo}
              </button>
            ))}
          </div>
        </div>

        {/* Visor deslizable */}
        <div className="relative w-full h-72 sm:h-96 md:h-[430px] rounded-3xl overflow-hidden border border-gray-800 bg-black select-none">
          {/* Capa DESPUÉS (fondo completo) */}
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${caso.imagenDespues}')` }}
          />
          <span className="absolute top-4 right-4 z-10 bg-orange-600/90 backdrop-blur-sm text-white text-[10px] font-black uppercase tracking-widest px-3.5 py-1.5 rounded-full">
            {caso.etiquetaDespues}
          </span>

          {/* Capa ANTES (recortada según slider) */}
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url('${caso.imagenAntes}')`,
              filter: "grayscale(75%) contrast(90%) brightness(75%)",
              clipPath: `inset(0 ${100 - posicion}% 0 0)`,
            }}
          />
          <span className="absolute top-4 left-4 z-10 bg-black/75 backdrop-blur-sm border border-white/10 text-gray-200 text-[10px] font-black uppercase tracking-widest px-3.5 py-1.5 rounded-full">
            {caso.etiquetaAntes}
          </span>

          {/* Línea divisoria + manija */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-orange-500 z-20 pointer-events-none"
            style={{ left: `${posicion}%` }}
          >
            <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-11 h-11 rounded-full bg-orange-600 border-2 border-white shadow-2xl flex items-center justify-center text-white">
              <SlidersHorizontal size={18} />
            </div>
          </div>

          {/* Input range transparente para arrastrar con mouse o dedo */}
          <input
            type="range"
            min={5}
            max={95}
            value={posicion}
            onChange={(e) => setPosicion(Number(e.target.value))}
            aria-label="Comparar antes y después"
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
          />
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-gray-400">
          <p>{caso.descripcion}</p>
          <span className="text-[10px] font-black uppercase tracking-widest text-orange-400 shrink-0">
            ← Arrastra para comparar →
          </span>
        </div>
      </div>

      {/* 2. PAQUETES DEL TALLER */}
      <div>
        <div className="text-center mb-10">
          <span className="inline-flex items-center gap-2 text-orange-500 text-[10px] font-black uppercase tracking-[0.3em] mb-2">
            <ShieldCheck size={14} /> Tarifas Claras en Sullana
          </span>
          <h2 className="text-2xl md:text-4xl font-black uppercase italic tracking-tighter text-white">
            Paquetes de <span className="text-orange-500">Mantenimiento</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PAQUETES.map((paq) => (
            <div
              key={paq.id}
              className={`rounded-[2.5rem] p-8 border flex flex-col justify-between gap-6 transition-all ${
                paq.destacado
                  ? "bg-gradient-to-b from-[#231915] to-[#1a1f2e] border-orange-500 shadow-2xl shadow-orange-950/30 md:-translate-y-2"
                  : "bg-[#1a1f2e] border-gray-800 shadow-xl"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                    ⏱️ {paq.tiempo}
                  </span>
                  {paq.destacado && (
                    <span className="inline-flex items-center gap-1 bg-orange-600 text-white text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full">
                      <Sparkles size={10} /> Más elegido
                    </span>
                  )}
                </div>

                <h3 className="text-xl font-black uppercase italic text-white mb-2">
                  {paq.nombre}
                </h3>

                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-sm font-black text-orange-400">S/.</span>
                  <span className="text-4xl font-black text-white">
                    {paq.precio}
                  </span>
                  <span className="text-[10px] text-gray-500 uppercase font-bold ml-1">
                    mano de obra
                  </span>
                </div>

                <ul className="space-y-3">
                  {paq.incluye.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs text-gray-300"
                    >
                      <span className="w-4 h-4 rounded-full bg-orange-600/20 text-orange-500 flex items-center justify-center shrink-0 mt-0.5">
                        <Check size={11} strokeWidth={3} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-gray-800/80">
                <button
                  type="button"
                  onClick={() => onReservarPaquete(`Paquete: ${paq.nombre}`)}
                  className={`w-full py-3.5 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    paq.destacado
                      ? "bg-orange-600 hover:bg-orange-500 text-white shadow-lg shadow-orange-900/30"
                      : "bg-white/10 hover:bg-orange-600 text-white"
                  }`}
                >
                  <Calendar size={14} /> Reservar Paquete
                </button>
                <button
                  type="button"
                  onClick={() => consultarPaquete(paq)}
                  className="w-full py-3 rounded-2xl bg-[#0a0e17] hover:bg-green-600/20 border border-gray-800 hover:border-green-500/40 text-gray-400 hover:text-green-400 font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <MessageCircle size={14} /> Consultar por WhatsApp
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
