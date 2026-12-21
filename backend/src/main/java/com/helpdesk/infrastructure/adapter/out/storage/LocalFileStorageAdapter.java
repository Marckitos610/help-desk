package com.helpdesk.infrastructure.adapter.out.storage;

import com.helpdesk.application.port.out.FileStoragePort;
import com.helpdesk.domain.exception.RecursoNoEncontradoException;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class LocalFileStorageAdapter implements FileStoragePort {

    private final Path rootDir;

    public LocalFileStorageAdapter(@Value("${app.storage.local-dir:./uploads}") String localDir) {
        this.rootDir = Paths.get(localDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootDir);
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo inicializar el directorio de adjuntos", e);
        }
    }

    @Override
    public String store(byte[] content, String originalFilename, String mimeType) {
        String ext = "";
        if (originalFilename != null && originalFilename.contains(".")) {
            ext = originalFilename.substring(originalFilename.lastIndexOf('.')).replaceAll("[^a-zA-Z0-9.]", "");
        }
        String storedName = UUID.randomUUID() + ext;
        Path target = rootDir.resolve(storedName).normalize();
        if (!target.startsWith(rootDir)) {
            throw new SecurityException("Ruta de almacenamiento inválida.");
        }
        try {
            Files.write(target, content);
            return storedName;
        } catch (IOException e) {
            throw new UncheckedIOException("Error al guardar archivo adjunto", e);
        }
    }

    @Override
    public byte[] load(String storedFilename) {
        Path target = rootDir.resolve(storedFilename).normalize();
        if (!target.startsWith(rootDir) || !Files.exists(target)) {
            throw new RecursoNoEncontradoException("Archivo adjunto no encontrado en almacenamiento.");
        }
        try {
            return Files.readAllBytes(target);
        } catch (IOException e) {
            throw new UncheckedIOException("Error al leer archivo adjunto", e);
        }
    }

    @Override
    public void delete(String storedFilename) {
        if (storedFilename == null || storedFilename.isBlank()) return;
        Path target = rootDir.resolve(storedFilename).normalize();
        if (!target.startsWith(rootDir)) {
            throw new SecurityException("Ruta de almacenamiento invÃ¡lida.");
        }
        try {
            Files.deleteIfExists(target);
        } catch (IOException e) {
            throw new UncheckedIOException("Error al eliminar archivo de perfil", e);
        }
    }
}

