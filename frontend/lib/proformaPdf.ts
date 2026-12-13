import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { ItemCotizacion } from "@/components/CarritoCotizacion";

function generarCodigoTemporal(): string {
  const ahora = new Date();
  const sufijo = String(ahora.getTime()).slice(-4);
  return `COT-${ahora.getFullYear()}-${sufijo}`;
}

function dibujarEncabezado(doc: jsPDF, tituloDoc: string, codigo: string): number {
  // Franja superior oscura
  doc.setFillColor(10, 14, 23);
  doc.rect(0, 0, 210, 38, "F");

  // Línea naranja de acento
  doc.setFillColor(234, 88, 12);
  doc.rect(0, 38, 210, 2.5, "F");

  // Marca
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("SULLANA MOTOS PRO", 14, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text("Taller Mecánico y Venta de Repuestos • Sullana, Piura, Perú", 14, 25);
  doc.text("WhatsApp: +51 937 389 454", 14, 31);

  // Bloque derecho: tipo y código
  doc.setTextColor(251, 146, 60);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(tituloDoc, 196, 17, { align: "right" });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text(`N° ${codigo}`, 196, 24, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  const fechaTexto = new Date().toLocaleString("es-PE", {
    dateStyle: "short",
    timeStyle: "short",
  });
  doc.text(`Emitido: ${fechaTexto}`, 196, 31, { align: "right" });

  return 50;
}

function dibujarPie(doc: jsPDF, yFinal: number, total: number, notaExtra?: string) {
  const yCaja = Math.min(yFinal + 10, 245);

  // Caja de total
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(234, 88, 12);
  doc.setLineWidth(0.6);
  doc.roundedRect(122, yCaja, 74, 20, 3, 3, "FD");

  doc.setTextColor(100, 116, 139);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("TOTAL ESTIMADO", 128, yCaja + 7.5);

  doc.setTextColor(234, 88, 12);
  doc.setFontSize(15);
  doc.text(`S/. ${total.toFixed(2)}`, 190, yCaja + 15.5, { align: "right" });

  // Condiciones
  doc.setTextColor(100, 116, 139);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("Validez de la proforma: 48 horas (sujeto a disponibilidad de stock).", 14, yCaja + 7);
  if (notaExtra) {
    doc.text(notaExtra, 14, yCaja + 13);
  }
  doc.text(
    "Presenta este documento en el taller o envíalo por WhatsApp al +51 937 389 454.",
    14,
    yCaja + 19
  );
}

export function descargarProformaRepuestos(
  items: ItemCotizacion[],
  codigo?: string
): string {
  const cod = codigo || generarCodigoTemporal();
  const doc = new jsPDF();
  const startY = dibujarEncabezado(doc, "PROFORMA DE REPUESTOS", cod);

  const total = items.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  autoTable(doc, {
    startY,
    head: [["#", "REPUESTO", "CANT.", "P. UNIT.", "SUBTOTAL"]],
    body: items.map((item, idx) => [
      String(idx + 1),
      item.nombre,
      String(item.cantidad),
      `S/. ${item.precio.toFixed(2)}`,
      `S/. ${(item.precio * item.cantidad).toFixed(2)}`,
    ]),
    headStyles: {
      fillColor: [234, 88, 12],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9,
    },
    styles: {
      fontSize: 9,
      cellPadding: 4,
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 12 },
      2: { halign: "center", cellWidth: 18 },
      3: { halign: "right", cellWidth: 28 },
      4: { halign: "right", cellWidth: 30, fontStyle: "bold" },
    },
  });

  const lastY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? startY + 30;
  dibujarPie(doc, lastY, total, "Precios expresados en Soles Peruanos (PEN).");

  doc.save(`Proforma-Repuestos-${cod}.pdf`);
  return cod;
}

export function descargarProformaMantenimiento(params: {
  tipoMoto: string;
  tiempoAprox: string;
  servicios: { nombre: string; detalle: string; precioAjustado: number; minutos: number }[];
  totalEstimado: number;
  codigo?: string;
}): string {
  const cod = params.codigo || generarCodigoTemporal();
  const doc = new jsPDF();
  const startY = dibujarEncabezado(doc, "PROFORMA DE SERVICIO", cod);

  doc.setTextColor(30, 41, 59);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`Tipo de moto: ${params.tipoMoto}`, 14, startY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`Tiempo estimado en taller: ~${params.tiempoAprox}`, 14, startY + 6);

  autoTable(doc, {
    startY: startY + 12,
    head: [["#", "SERVICIO", "DETALLE", "TIEMPO", "ESTIMADO"]],
    body: params.servicios.map((s, idx) => [
      String(idx + 1),
      s.nombre,
      s.detalle,
      `${s.minutos} min`,
      `S/. ${s.precioAjustado.toFixed(2)}`,
    ]),
    headStyles: {
      fillColor: [234, 88, 12],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9,
    },
    styles: {
      fontSize: 8.5,
      cellPadding: 3.5,
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 10 },
      3: { halign: "center", cellWidth: 22 },
      4: { halign: "right", cellWidth: 28, fontStyle: "bold" },
    },
  });

  const lastY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? startY + 45;
  dibujarPie(
    doc,
    lastY,
    params.totalEstimado,
    "* Precio referencial en mano de obra. Repuestos adicionales se confirman en taller."
  );

  doc.save(`Proforma-Mantenimiento-${cod}.pdf`);
  return cod;
}
