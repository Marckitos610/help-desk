-- =============================================================================
-- V1__init_schema.sql
-- Esquema inicial escalable para Help Desk / Bug Tracker
-- =============================================================================

CREATE TABLE roles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL,
    descripcion VARCHAR(255),
    es_area_operativa BOOLEAN NOT NULL DEFAULT FALSE,
    es_admin BOOLEAN NOT NULL DEFAULT FALSE,
    puede_ver_todos BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE areas (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(150) UNIQUE NOT NULL,
    descripcion VARCHAR(255),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE prioridades (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL,
    nivel_orden INT NOT NULL,
    tiempo_objetivo_minutos INT NOT NULL,
    color_hex VARCHAR(20),
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE tipos_incidencia (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    area_id BIGINT NOT NULL REFERENCES areas(id),
    nombre VARCHAR(150) NOT NULL,
    descripcion VARCHAR(255),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uk_tipos_incidencia_area_nombre UNIQUE (area_id, nombre)
);

CREATE TABLE usuarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre_completo VARCHAR(255) NOT NULL,
    correo VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol_id BIGINT NOT NULL REFERENCES roles(id),
    area_id BIGINT REFERENCES areas(id),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id),
    token_hash VARCHAR(255) UNIQUE NOT NULL,
    expira_en TIMESTAMPTZ NOT NULL,
    revocado BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE SEQUENCE ticket_folio_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE tickets (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    folio VARCHAR(50) UNIQUE NOT NULL,
    asunto VARCHAR(255) NOT NULL,
    descripcion TEXT NOT NULL,
    estado VARCHAR(50) NOT NULL,
    solicitante_id BIGINT NOT NULL REFERENCES usuarios(id),
    area_id BIGINT NOT NULL REFERENCES areas(id),
    tipo_incidencia_id BIGINT NOT NULL REFERENCES tipos_incidencia(id),
    prioridad_id BIGINT NOT NULL REFERENCES prioridades(id),
    asignado_a_id BIGINT REFERENCES usuarios(id),
    fecha_limite_sla TIMESTAMPTZ,
    fecha_primera_respuesta TIMESTAMPTZ,
    fecha_resolucion TIMESTAMPTZ,
    fecha_cierre TIMESTAMPTZ,
    alerta_por_vencer_enviada BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ticket_comentarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tickets(id),
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id),
    contenido TEXT NOT NULL,
    es_nota_interna BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ticket_adjuntos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tickets(id),
    comentario_id BIGINT REFERENCES ticket_comentarios(id),
    subido_por_id BIGINT NOT NULL REFERENCES usuarios(id),
    nombre_original VARCHAR(255) NOT NULL,
    nombre_almacenado VARCHAR(255) UNIQUE NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    tamano_bytes BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ticket_historial (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES tickets(id),
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id),
    tipo_movimiento VARCHAR(100) NOT NULL,
    valor_anterior VARCHAR(255),
    valor_nuevo VARCHAR(255),
    motivo TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ticket_evaluaciones (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id BIGINT UNIQUE NOT NULL REFERENCES tickets(id),
    evaluado_por_id BIGINT NOT NULL REFERENCES usuarios(id),
    calificacion SMALLINT NOT NULL CHECK (calificacion BETWEEN 1 AND 5),
    comentario TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notificaciones (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id),
    ticket_id BIGINT REFERENCES tickets(id),
    titulo VARCHAR(255) NOT NULL,
    mensaje VARCHAR(500) NOT NULL,
    leida BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE configuracion_sistema (
    clave VARCHAR(100) PRIMARY KEY,
    valor VARCHAR(255) NOT NULL,
    descripcion VARCHAR(255),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices de consulta y rendimiento
CREATE INDEX idx_tickets_estado ON tickets(estado);
CREATE INDEX idx_tickets_area ON tickets(area_id);
CREATE INDEX idx_tickets_solicitante ON tickets(solicitante_id);
CREATE INDEX idx_tickets_asignado ON tickets(asignado_a_id);
CREATE INDEX idx_tickets_prioridad ON tickets(prioridad_id);
CREATE INDEX idx_tickets_fecha_limite_sla ON tickets(fecha_limite_sla);
CREATE INDEX idx_tickets_created_at ON tickets(created_at DESC);
CREATE INDEX idx_ticket_comentarios_ticket ON ticket_comentarios(ticket_id, created_at);
CREATE INDEX idx_ticket_adjuntos_ticket ON ticket_adjuntos(ticket_id);
CREATE INDEX idx_ticket_historial_ticket ON ticket_historial(ticket_id, created_at);
CREATE INDEX idx_notificaciones_usuario_leida ON notificaciones(usuario_id, leida, created_at DESC);
CREATE INDEX idx_refresh_tokens_usuario ON refresh_tokens(usuario_id);

