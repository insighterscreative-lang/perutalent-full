package com.INSIGHTERS_PERU.Up.Work.Perusalen.dto;

import java.util.List;

public class BusquedaDTO {

    public record Perfil(
            String tipo,
            Long id,
            String nombre,
            String iniciales,
            boolean tieneImagen,
            String subtitulo,
            String descripcion,
            List<String> categorias,
            Double promedio,
            long calificaciones
    ) {
    }
}
