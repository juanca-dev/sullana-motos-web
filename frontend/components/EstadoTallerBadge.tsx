"use client";

import { useEffect, useState } from "react";

interface EstadoHorario {
  abierto: boolean;
  etiqueta: string;
}

// Horario del taller (hora Perú - America/Lima)
// Lunes a Sábado: 08:00 - 19:00 | Domingo: 09:00 - 13:00
function calcularEstadoPeru(): EstadoHorario {
  const ahora = new Date();
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Lima",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(ahora);

  const dia = partes.find((p) => p.type === "weekday")?.value ?? "Mon";
  const hora = Number(partes.find((p) => p.type === "hour")?.value ?? 0);
  const minuto = Number(partes.find((p) => p.type === "minute")?.value ?? 0);
  const minutosActuales = hora * 60 + minuto;

  const esDomingo = dia === "Sun";
  const apertura = esDomingo ? 9 * 60 : 8 * 60;
  const cierre = esDomingo ? 13 * 60 : 19 * 60;

  if (minutosActuales >= apertura && minutosActuales < cierre) {
    return {
      abierto: true,
      etiqueta: esDomingo
        ? "Abierto ahora • Hasta 1:00 PM"
        : "Abierto ahora • Hasta 7:00 PM",
    };
  }

  // Si aún no abre hoy
  if (minutosActuales < apertura) {
    return {
      abierto: false,
      etiqueta: esDomingo
        ? "Cerrado • Abrimos hoy 9:00 AM"
        : "Cerrado • Abrimos hoy 8:00 AM",
    };
  }

  // Ya cerró por hoy: ver si mañana es domingo
  const mananaEsDomingo = dia === "Sat";
  return {
    abierto: false,
    etiqueta: mananaEsDomingo
      ? "Cerrado • Mañana 9:00 AM"
      : "Cerrado • Mañana 8:00 AM",
  };
}

export default function EstadoTallerBadge() {
  const [estado, setEstado] = useState<EstadoHorario | null>(null);

  useEffect(() => {
    const actualizar = () => setEstado(calcularEstadoPeru());
    actualizar();
    const id = setInterval(actualizar, 60_000);
    return () => clearInterval(id);
  }, []);

  if (!estado) return null;

  return (
    <div
      className={`hidden md:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${
        estado.abierto
          ? "bg-green-500/10 border-green-500/30 text-green-400"
          : "bg-red-500/10 border-red-500/30 text-red-400"
      }`}
    >
      <span className="relative flex h-2 w-2">
        {estado.abierto && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
        )}
        <span
          className={`relative inline-flex rounded-full h-2 w-2 ${
            estado.abierto ? "bg-green-400" : "bg-red-400"
          }`}
        />
      </span>
      <span>{estado.etiqueta}</span>
    </div>
  );
}
