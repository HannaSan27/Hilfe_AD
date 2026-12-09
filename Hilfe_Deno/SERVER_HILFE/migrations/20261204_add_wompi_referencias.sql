-- Tabla de referencias de pago para recargas con Wompi.
CREATE TABLE IF NOT EXISTS `wompi_referencias` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `referencia` VARCHAR(100) NOT NULL,
  `monto` DECIMAL(12,2) NOT NULL,
  `tipo` VARCHAR(20) NOT NULL DEFAULT 'RECARGA',
  `estado` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  `wompi_id` VARCHAR(100) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_wompi_referencia` (`referencia`),
  INDEX `idx_wompi_user` (`user_id`, `created_at`),
  CONSTRAINT `fk_wompi_referencia_user` FOREIGN KEY (`user_id`) REFERENCES `usuarios` (`Id_Usuario`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
