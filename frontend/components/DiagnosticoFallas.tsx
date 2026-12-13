"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  Activity,
  AlertTriangle,
  Calendar,
  MessageCircle,
  Plus,
  CheckCircle2,
  Stethoscope,
} from "lucide-react";

export interface ProductoDiagnostico {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  imagenUrl?: string;
  categoria?: string;
  compatibilidad?: string;
}

interface Sintoma {
  id: string;
  titulo: string;
  subtitulo: string;
  urgencia: "Alta" | "Media";
  causas: string[];
  keywords: string[];
}

const SINTOMAS: Sintoma[] = [
  {
    id: "no-enciende",
    titulo: "No enciende con botón",
    subtitulo: "Arranque débil o tablero sin luz",
    urgencia: "Alta",
    causas: [
      "Batería descargada o sulfatada",
      "Bujía gastada o sin chispa",
      "Relé de arranque o fusible abierto",
    ],
    keywords: ["bateria", "batería", "bujia", "bujía", "arranque", "electrico", "eléctrico"],
  },
  {
    id: "frenos",
    titulo: "Chilla o frena poco",
    subtitulo: "Manija suave o ruido metálico",
    urgencia: "Alta",
    causas: [
      "Pastillas o zapatas desgastadas",
      "Disco de freno cristalizado o rayado",
      "Aire o falta de líquido de frenos",
    ],
    keywords: ["freno", "pastilla", "disco", "zapata"],
  },
  {
    id: "fuerza",
    titulo: "Pierde fuerza o se ahoga",
    subtitulo: "Tirones al acelerar o consumo alto",
    urgencia: "Media",
    causas: [
      "Carburador sucio o descalibrado",
      "Bujía con electrodo desgastado",
      "Aceite degradado o filtro tapado",
    ],
    keywords: ["carburador", "bujia", "bujía", "aceite", "motor", "filtro"],
  },
  {
    id: "luces",
    titulo: "Luz baja o direccionales fallan",
    subtitulo: "Poca visibilidad de noche",
    urgencia: "Media",
    causas: [
      "Foco halógeno agotado o quemado",
      "Direccional con falso contacto",
      "Batería con baja retención de carga",
    ],
    keywords: ["faro", "led", "direccional", "luz", "bateria", "batería"],
  },
  {
    id: "llantas",
    titulo: "Llanta baja o vibra al rodar",
    subtitulo: "Inestabilidad en curvas o baches",
    urgencia: "Alta",
    causas: [
      "Cámara pinchada o válvula con fuga",
      "Llanta desgastada o deformada",
      "Desbalanceo o presión incorrecta",
    ],
    keywords: ["llanta", "camara", "cámara", "aro", "neumatico", "neumático"],
  },
  {
    id: "espejos",
    titulo: "Accesorios rotos o flojos",
    subtitulo: "Caída leve o vibración en ruta",
    urgencia: "Media",
    causas: [
      "Espejos desajustados o fracturados",
      "Direccionales partidas por golpe",
      "Soportes o tornillería floja",
    ],
    keywords: ["espejo", "direccional", "faro", "accesorio"],
  },
];

interface Props {
  productos: ProductoDiagnostico[];
  onVerProducto: (p: ProductoDiagnostico) => void;
  onAgregarCarrito: (p: ProductoDiagnostico) => void;
  onAgendarFalla: (resumen: string) => void;
  onEnviarWhatsApp: (mensaje: string) => void;
}

export default function DiagnosticoFallas({
  productos,
  onVerProducto,
  onAgregarCarrito,
  onAgendarFalla,
  onEnviarWhatsApp,
}: Props) {
  const [sintomaId, setSintomaId] = useState<string>(SINTOMAS[0].id);

  const sintomaActual = useMemo(
    () => SINTOMAS.find((s) => s.id === sintomaId) ?? SINTOMAS[0],
    [sintomaId]
  );

  const repuestosSugeridos = useMemo(() => {
    const coincidencias = productos.filter((p) => {
      if (p.stock <= 0) return false;
      const texto = `${p.nombre} ${p.categoria || ""} ${p.compatibilidad || ""}`.toLowerCase();
      return sintomaActual.keywords.some((kw) => texto.includes(kw));
    });
    return coincidencias.slice(0, 4);
  }, [productos, sintomaActual]);

  const consultarMecanico = () => {
    onEnviarWhatsApp(
      `🩺 *DIAGNÓSTICO RÁPIDO*\n\nHola Sullana Motos, mi moto presenta este síntoma:\n\n⚠️ *Problema:* ${sintomaActual.titulo}\n\n¿Me podrían orientar o dar un horario para revisarla en el taller?`
    );
  };

  return (
    <section
      id="diagnostico"
      className="max-w-7xl mx-auto px-6 pb-20 scroll-mt-24"
    >
      <div className="bg-[#1a1f2e] border border-gray-800 rounded-[2.5rem] p-8 md:p-10 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-2 text-orange-500 text-[10px] font-black uppercase tracking-[0.3em] mb-2">
              <Stethoscope size={14} /> Diagnóstico Inteligente
            </span>
            <h2 className="text-2xl md:text-4xl font-black uppercase italic tracking-tighter text-white">
              ¿Qué le pasa a <span className="text-orange-500">tu moto?</span>
            </h2>
          </div>
          <p className="text-xs text-gray-400 max-w-md">
            Selecciona el síntoma y te mostramos las causas más comunes junto con los repuestos que tenemos en stock ahora mismo.
          </p>
        </div>

        {/* Selector de síntomas */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
          {SINTOMAS.map((s) => {
            const activo = s.id === sintomaId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSintomaId(s.id)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  activo
                    ? "bg-orange-600/15 border-orange-500 text-white shadow-lg shadow-orange-950/30"
                    : "bg-[#0a0e17] border-gray-800 text-gray-400 hover:border-gray-700 hover:text-white"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Activity
                    size={16}
                    className={activo ? "text-orange-500" : "text-gray-600"}
                  />
                  <span
                    className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full ${
                      s.urgencia === "Alta"
                        ? "bg-red-500/15 text-red-400"
                        : "bg-yellow-500/15 text-yellow-400"
                    }`}
                  >
                    {s.urgencia}
                  </span>
                </div>
                <p className="text-xs font-black leading-tight text-white">
                  {s.titulo}
                </p>
                <p className="text-[10px] text-gray-500 mt-1 leading-snug">
                  {s.subtitulo}
                </p>
              </button>
            );
          })}
        </div>

        {/* Resultado del diagnóstico + Repuestos en stock */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Causas y acciones */}
          <div className="bg-[#0a0e17] border border-gray-800 rounded-3xl p-6 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle size={16} className="text-orange-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-orange-400">
                  Posibles causas frecuentes
                </span>
              </div>
              <h3 className="text-lg font-black uppercase italic text-white mb-4">
                {sintomaActual.titulo}
              </h3>
              <ul className="space-y-3">
                {sintomaActual.causas.map((causa) => (
                  <li
                    key={causa}
                    className="flex items-start gap-2.5 text-xs text-gray-300"
                  >
                    <CheckCircle2
                      size={15}
                      className="text-orange-500 shrink-0 mt-0.5"
                    />
                    <span>{causa}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-gray-800">
              <button
                type="button"
                onClick={() => onAgendarFalla(`Revisión: ${sintomaActual.titulo}`)}
                className="w-full bg-orange-600 hover:bg-orange-500 text-white py-3.5 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Calendar size={14} /> Agendar Revisión
              </button>
              <button
                type="button"
                onClick={consultarMecanico}
                className="w-full bg-white/5 hover:bg-green-600 border border-gray-800 text-gray-300 hover:text-white py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <MessageCircle size={14} /> Preguntar al Mecánico
              </button>
            </div>
          </div>

          {/* Repuestos reales de MariaDB recomendados */}
          <div className="lg:col-span-2 bg-[#0a0e17] border border-gray-800 rounded-3xl p-6">
            <div className="flex items-center justify-between mb-5">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                Repuestos compatibles en stock ahora
              </span>
              <span className="text-[10px] font-bold text-green-400 bg-green-500/10 border border-green-500/20 px-3 py-1 rounded-full">
                {repuestosSugeridos.length} disponibles
              </span>
            </div>

            {repuestosSugeridos.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-center px-4">
                <p className="text-xs font-bold text-gray-400">
                  Tenemos revisión técnica disponible para esta falla.
                </p>
                <p className="text-[11px] text-gray-500 mt-1">
                  Escríbenos por WhatsApp con el modelo de tu moto para confirmar el repuesto exacto.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {repuestosSugeridos.map((p) => (
                  <div
                    key={p.id}
                    className="bg-[#1a1f2e] border border-gray-800 hover:border-orange-500/60 rounded-2xl p-4 flex items-center gap-4 transition-all group"
                  >
                    <div
                      onClick={() => onVerProducto(p)}
                      className="relative w-16 h-16 rounded-xl overflow-hidden bg-black shrink-0 border border-gray-800 cursor-pointer"
                    >
                      <Image
                        src={
                          p.imagenUrl ||
                          "https://img.freepik.com/vector-premium/icono-neumatico-moto_43605-2070.jpg"
                        }
                        alt={p.nombre}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform"
                        unoptimized
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => onVerProducto(p)}
                        className="text-xs font-black text-white hover:text-orange-400 text-left truncate block w-full cursor-pointer"
                      >
                        {p.nombre}
                      </button>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm font-black text-orange-500">
                          S/. {p.precio.toFixed(2)}
                        </span>
                        <span className="text-[9px] text-green-400 font-bold uppercase">
                          • {p.stock} unid
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAgregarCarrito(p)}
                      title="Agregar a mi cotización"
                      className="p-2.5 bg-orange-600/20 hover:bg-orange-600 text-orange-400 hover:text-white rounded-xl transition-all shrink-0 cursor-pointer"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
