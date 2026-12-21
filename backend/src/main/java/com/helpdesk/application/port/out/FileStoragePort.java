package com.helpdesk.application.port.out;

public interface FileStoragePort {
    String store(byte[] content, String originalFilename, String mimeType);
    byte[] load(String storedFilename);
    void delete(String storedFilename);
}

