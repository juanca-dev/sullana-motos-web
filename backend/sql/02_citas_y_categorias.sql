-- Tabla de citas de mantenimiento + columnas de categoría/compatibilidad en productos
CREATE TABLE IF NOT EXISTS citas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cliente_nombre VARCHAR(120) NOT NULL DEFAULT '',
    telefono VARCHAR(30) NOT NULL DEFAULT '',
    moto VARCHAR(120) NOT NULL DEFAULT '',
    fecha VARCHAR(10) NOT NULL,
    hora VARCHAR(5) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_citas_fecha (fecha, hora)
);

ALTER TABLE productos ADD COLUMN IF NOT EXISTS categoria VARCHAR(60) NOT NULL DEFAULT 'General';
ALTER TABLE productos ADD COLUMN IF NOT EXISTS compatibilidad VARCHAR(180) NULL;
