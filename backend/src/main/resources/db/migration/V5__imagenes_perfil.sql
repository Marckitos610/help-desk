ALTER TABLE usuarios
    ADD COLUMN foto_archivo VARCHAR(255),
    ADD COLUMN foto_mime_type VARCHAR(100),
    ADD COLUMN portada_archivo VARCHAR(255),
    ADD COLUMN portada_mime_type VARCHAR(100),
    ADD COLUMN portada_estilo VARCHAR(255) NOT NULL DEFAULT 'bg-gradient-to-r from-primary to-primary/60';
