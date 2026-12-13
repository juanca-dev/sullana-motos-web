-- Tabla de ventas reales para Sullana Motos PRO (db_empresa_lab)
-- El backend la crea automáticamente al iniciar si todavía no existe.
CREATE TABLE IF NOT EXISTS ventas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT NOT NULL,
    nombre_producto VARCHAR(255) NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10,2) NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    usuario VARCHAR(100) NOT NULL DEFAULT '',
    INDEX idx_ventas_fecha (fecha)
);
