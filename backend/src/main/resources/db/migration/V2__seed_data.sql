-- =============================================================================
-- V2__seed_data.sql
-- Datos semilla para una empresa: roles, áreas, prioridades y usuarios ficticios
-- Contraseña por defecto para usuarios semilla: "password"
-- =============================================================================

INSERT INTO roles (nombre, descripcion, es_area_operativa, es_admin, puede_ver_todos) VALUES
    ('ADMIN', 'Administrador global del sistema y catálogos', TRUE, TRUE, TRUE),
    ('SUPERVISOR', 'Supervisor con visibilidad global e indicadores', FALSE, FALSE, TRUE),
    ('AGENTE', 'Agente operativo asignado a un área de atención', TRUE, FALSE, FALSE),
    ('SOLICITANTE', 'Usuario final que reporta incidencias o solicitudes', FALSE, FALSE, FALSE);

INSERT INTO areas (nombre, descripcion, activo) VALUES
    ('Sistemas', 'Soporte de equipos, cuentas, redes y aplicaciones', TRUE),
    ('Recursos Humanos', 'Atención de solicitudes de personal', TRUE),
    ('Mantenimiento', 'Revisión y reparación de instalaciones y equipo', TRUE),
    ('Administración', 'Gestión de compras, espacios y servicios internos', TRUE);
INSERT INTO prioridades (nombre, nivel_orden, tiempo_objetivo_minutos, color_hex, activo) VALUES
    ('Crítica', 1, 60, '#DC2626', TRUE),
    ('Alta', 2, 480, '#EA580C', TRUE),
    ('Media', 3, 1440, '#CA8A04', TRUE),
    ('Baja', 4, 2400, '#2563EB', TRUE);

-- Tipos de incidencia para Soporte Técnico (id = 1)
INSERT INTO tipos_incidencia (area_id, nombre, descripcion, activo)
SELECT id, 'Falla de acceso o credenciales', 'Problemas de inicio de sesión, permisos o recuperación de cuenta', TRUE
FROM areas WHERE nombre = 'Sistemas';

INSERT INTO tipos_incidencia (area_id, nombre, descripcion, activo)
SELECT id, 'Soporte de software o estación', 'Instalación, configuración o falla de aplicaciones', TRUE
FROM areas WHERE nombre = 'Sistemas';

-- Tipos de incidencia para Infraestructura (id = 2)
INSERT INTO tipos_incidencia (area_id, nombre, descripcion, activo)
SELECT id, 'Falla de red o conectividad', 'Caída de red, Wi-Fi o latencia severa', TRUE
FROM areas WHERE nombre = 'Mantenimiento';

INSERT INTO tipos_incidencia (area_id, nombre, descripcion, activo)
SELECT id, 'Mantenimiento de hardware o instalaciones', 'Daño físico en equipo, energía o climatización', TRUE
FROM areas WHERE nombre = 'Mantenimiento';

-- Tipos de incidencia para Desarrollo y Bugs (id = 3)
INSERT INTO tipos_incidencia (area_id, nombre, descripcion, activo)
SELECT id, 'Bug en producción', 'Comportamiento incorrecto o error crítico en aplicación', TRUE
FROM areas WHERE nombre = 'Sistemas';

INSERT INTO tipos_incidencia (area_id, nombre, descripcion, activo)
SELECT id, 'Solicitud de mejora', 'Nueva funcionalidad o ajuste de flujo existente', TRUE
FROM areas WHERE nombre = 'Sistemas';

-- Tipos de incidencia para Operaciones (id = 4)
INSERT INTO tipos_incidencia (area_id, nombre, descripcion, activo)
SELECT id, 'Requerimiento operativo', 'Solicitud estándar de servicio o trámite interno', TRUE
FROM areas WHERE nombre = 'Administración';

-- Usuarios semilla (password: "password" -> BCrypt cost 10)
INSERT INTO usuarios (nombre_completo, correo, password_hash, rol_id, area_id, activo)
SELECT 'Alex Rivera', 'alex.rivera@helpdesk.com',
       '$2a$10$aw5C/o2wFwlJJ63.mbpaceyST.7Q5QYDRyOfAnNif6BvedAJOVg2m',
       r.id, a.id, TRUE
FROM roles r, areas a
WHERE r.nombre = 'ADMIN' AND a.nombre = 'Sistemas';

INSERT INTO usuarios (nombre_completo, correo, password_hash, rol_id, area_id, activo)
SELECT 'Morgan Silva', 'morgan.silva@helpdesk.com',
       '$2a$10$aw5C/o2wFwlJJ63.mbpaceyST.7Q5QYDRyOfAnNif6BvedAJOVg2m',
       r.id, NULL, TRUE
FROM roles r
WHERE r.nombre = 'SUPERVISOR';

INSERT INTO usuarios (nombre_completo, correo, password_hash, rol_id, area_id, activo)
SELECT 'Taylor Navarro', 'taylor.navarro@helpdesk.com',
       '$2a$10$aw5C/o2wFwlJJ63.mbpaceyST.7Q5QYDRyOfAnNif6BvedAJOVg2m',
       r.id, a.id, TRUE
FROM roles r, areas a
WHERE r.nombre = 'AGENTE' AND a.nombre = 'Sistemas';

INSERT INTO usuarios (nombre_completo, correo, password_hash, rol_id, area_id, activo)
SELECT 'Jordan Reyes', 'jordan.reyes@helpdesk.com',
       '$2a$10$aw5C/o2wFwlJJ63.mbpaceyST.7Q5QYDRyOfAnNif6BvedAJOVg2m',
       r.id, NULL, TRUE
FROM roles r
WHERE r.nombre = 'SOLICITANTE';

-- Configuración parametrizable por defecto
INSERT INTO configuracion_sistema (clave, valor, descripcion) VALUES
    ('sla.workday.start', '07:00', 'Hora de inicio de jornada laboral (HH:mm)'),
    ('sla.workday.end', '21:00', 'Hora de fin de jornada laboral (HH:mm)'),
    ('sla.workdays', 'MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY', 'Días hábiles para cálculo de SLA'),
    ('sla.warning.percent', '80', 'Porcentaje de SLA consumido para marcar porVencer'),
    ('ticket.auto_close.business_hours', '72', 'Horas hábiles tras RESUELTA para cierre automático');

