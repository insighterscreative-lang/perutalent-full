package com.INSIGHTERS_PERU.Up.Work.Perusalen.dto;

import java.util.List;

public final class PerfilExtraDTO {

    private PerfilExtraDTO() {
    }

    public record Experiencia(
            Long id,
            String cargo,
            String empresa,
            String fechaInicio,
            String fechaFin,
            boolean actual,
            String descripcion
    ) {
    }

    public record ExperienciaRequest(
            String cargo,
            String empresa,
            String fechaInicio,
            String fechaFin,
            Boolean actual,
            String descripcion
    ) {
    }

    public record CertificadoItem(
            Long id,
            String nombre,
            String institucion,
            String fechaEmision,
            String enlaceVerificacion,
            boolean tieneArchivo,
            String archivoNombre,
            String contentType
    ) {
    }

    public record Pieza(
            Long id,
            String titulo,
            String descripcion,
            Long idCategoria,
            String categoria,
            String tipo,
            String enlace,
            String plataforma,
            boolean tieneArchivo,
            String archivoNombre,
            String contentType,
            Long idTrabajo,
            String fecha,
            List<Medio> medios
    ) {
    }

    /** Un archivo de la pieza: id 0 es la portada; los demás se piden por su id. */
    public record Medio(Long id, String nombre, String contentType) {
    }
}
