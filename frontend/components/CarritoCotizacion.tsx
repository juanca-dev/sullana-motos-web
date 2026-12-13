"use client";

import Image from "next/image";
import { X, Trash2, MessageCircle, ShoppingBag, Plus, Minus, FileDown } from "lucide-react";
import { toast } from "react-hot-toast";
import { descargarProformaRepuestos } from "@/lib/proformaPdf";
import { registrarCotizacion } from "@/lib/api";

export interface ItemCotizacion {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  imagenUrl?: string;
  cantidad: number;
}

interface Props {
  abierto: boolean;
  items: ItemCotizacion[];
  onCerrar: () => void;
  onCambiarCantidad: (id: number, delta: number) => void;
  onEliminar: (id: number) => void;
  onVaciar: () => void;
  onEnviarWhatsApp: () => void;
}

export default function CarritoCotizacion({
  abierto,
  items,
  onCerrar,
  onCambiarCantidad,
  onEliminar,
  onVaciar,
  onEnviarWhatsApp,
}: Props) {
  if (!abierto) return null;

  const total = items.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
  const totalUnidades = items.reduce((acc, item) => acc + item.cantidad, 0);

  return (
    <div
      className="fixed inset-0 z-[110] flex justify-end bg-black/60 backdrop-blur-sm"
      onClick={onCerrar}
    >
      <aside
        className="w-full max-w-md bg-[#121722] border-l border-gray-800 h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header del drawer */}
        <div className="p-6 border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-orange-600/20 border border-orange-500/30 p-2.5 rounded-xl">
              <ShoppingBag size={20} className="text-orange-500" />
            </div>
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-white">
                Mi Cotización
              </h3>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                {totalUnidades} {totalUnidades === 1 ? "repuesto" : "repuestos"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar cotización"
            className="p-2 rounded-full bg-white/5 hover:bg-orange-600 text-gray-400 hover:text-white transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Lista de repuestos */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="bg-[#1a1f2e] p-5 rounded-3xl border border-gray-800 mb-4">
                <ShoppingBag size={32} className="text-gray-600" />
              </div>
              <p className="text-sm font-black uppercase text-gray-300">
                Tu lista está vacía
              </p>
              <p className="text-xs text-gray-500 mt-2 max-w-xs">
                Haz clic en cualquier repuesto del catálogo y agrégalo aquí para cotizar varios productos a la vez por WhatsApp.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="bg-[#1a1f2e] border border-gray-800 rounded-2xl p-4 flex gap-4 items-center"
              >
                <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-black shrink-0 border border-gray-800">
                  <Image
                    src={
                      item.imagenUrl ||
                      "https://img.freepik.com/vector-premium/icono-neumatico-moto_43605-2070.jpg"
                    }
                    alt={item.nombre}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-black text-white truncate">
                    {item.nombre}
                  </p>
                  <p className="text-[11px] text-orange-400 font-bold mt-0.5">
                    S/. {item.precio.toFixed(2)} c/u
                  </p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onCambiarCantidad(item.id, -1)}
                        className="w-7 h-7 rounded-lg bg-[#0a0e17] border border-gray-800 hover:border-orange-500 flex items-center justify-center text-white transition-all cursor-pointer"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-xs font-black w-6 text-center text-white">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCambiarCantidad(item.id, 1)}
                        className="w-7 h-7 rounded-lg bg-[#0a0e17] border border-gray-800 hover:border-orange-500 flex items-center justify-center text-white transition-all cursor-pointer"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <span className="text-xs font-black text-white">
                      S/. {(item.precio * item.cantidad).toFixed(2)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onEliminar(item.id)}
                  aria-label="Quitar repuesto"
                  className="p-2 text-gray-500 hover:text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer del drawer */}
        {items.length > 0 && (
          <div className="p-6 border-t border-gray-800 bg-[#0a0e17] space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                Total estimado
              </span>
              <span className="text-2xl font-black text-orange-500">
                S/. {total.toFixed(2)}
              </span>
            </div>
            <button
              type="button"
              onClick={onEnviarWhatsApp}
              className="w-full bg-green-600 hover:bg-green-500 text-white py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg shadow-green-950/40 cursor-pointer"
            >
              <MessageCircle size={18} /> Enviar Pedido por WhatsApp
            </button>
            <button
              type="button"
              onClick={async () => {
                const resumen = items
                  .map((i) => `${i.cantidad}x ${i.nombre}`)
                  .join(", ");
                const detalleJson = JSON.stringify(
                  items.map((i) => ({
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
                const cod = descargarProformaRepuestos(items, codigoReal);
                toast.success(`Proforma ${cod} guardada y descargada en PDF`);
              }}
              className="w-full bg-white/5 hover:bg-orange-600/20 border border-gray-800 hover:border-orange-500/50 text-gray-200 hover:text-orange-400 py-3.5 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <FileDown size={16} /> Descargar Proforma PDF
            </button>
            <button
              type="button"
              onClick={onVaciar}
              className="w-full text-[10px] font-bold uppercase tracking-widest text-gray-500 hover:text-red-400 transition-colors cursor-pointer"
            >
              Vaciar lista
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
