-- Tabla de cotizaciones (repuestos y mantenimiento) para Sullana Motos PRO
CREATE TABLE IF NOT EXISTS cotizaciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(24) NOT NULL DEFAULT '',
    tipo VARCHAR(20) NOT NULL DEFAULT 'repuestos',
    cliente_nombre VARCHAR(120) NOT NULL DEFAULT 'Cliente Web',
    resumen VARCHAR(300) NOT NULL DEFAULT '',
    detalle_json TEXT NOT NULL,
    total DECIMAL(10,2) NOT NULL DEFAULT 0,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cotizaciones_fecha (fecha),
    INDEX idx_cotizaciones_codigo (codigo)
);
