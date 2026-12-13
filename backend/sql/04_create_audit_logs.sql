-- Tabla de auditoría de acciones del negocio para Sullana Motos PRO
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    usuario VARCHAR(100) NOT NULL DEFAULT '',
    accion VARCHAR(50) NOT NULL DEFAULT '',
    entidad VARCHAR(50) NOT NULL DEFAULT '',
    detalle VARCHAR(400) NOT NULL DEFAULT '',
    ip VARCHAR(64) NOT NULL DEFAULT '',
    INDEX idx_audit_fecha (fecha),
    INDEX idx_audit_accion (accion)
);
