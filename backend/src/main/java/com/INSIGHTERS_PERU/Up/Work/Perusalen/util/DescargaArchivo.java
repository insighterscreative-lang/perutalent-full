package com.INSIGHTERS_PERU.Up.Work.Perusalen.util;

import java.nio.charset.StandardCharsets;

import org.springframework.core.io.InputStreamResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.service.S3StorageService;

import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;

public final class DescargaArchivo {

    private DescargaArchivo() {
    }

    public static ResponseEntity<InputStreamResource> responder(
            S3StorageService s3StorageService,
            String key,
            String nombre,
            String contentType
    ) {
        ResponseInputStream<GetObjectResponse> archivo = s3StorageService.descargarArchivo(key);
        GetObjectResponse respuesta = archivo.response();

        String tipo = contentType != null && !contentType.isBlank()
                ? contentType
                : respuesta.contentType() != null ? respuesta.contentType() : MediaType.APPLICATION_OCTET_STREAM_VALUE;

        ContentDisposition disposicion = ContentDisposition.inline()
                .filename(nombre == null || nombre.isBlank() ? "archivo" : nombre, StandardCharsets.UTF_8)
                .build();

        ResponseEntity.BodyBuilder builder = ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposicion.toString())
                .contentType(MediaType.parseMediaType(tipo));

        Long largo = respuesta.contentLength();
        if (largo != null && largo > 0) {
            builder.contentLength(largo);
        }

        return builder.body(new InputStreamResource(archivo));
    }
}
