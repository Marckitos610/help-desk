CREATE TABLE actividad_administrativa (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuarios(id),
    accion VARCHAR(60) NOT NULL,
    detalle VARCHAR(500) NOT NULL,
    entidad VARCHAR(100),
    entidad_id VARCHAR(100),
    ip VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_actividad_admin_fecha ON actividad_administrativa(created_at DESC);
CREATE INDEX idx_actividad_admin_usuario ON actividad_administrativa(usuario_id, created_at DESC);
