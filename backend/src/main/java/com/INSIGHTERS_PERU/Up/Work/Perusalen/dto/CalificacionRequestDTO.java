package com.INSIGHTERS_PERU.Up.Work.Perusalen.dto;

import java.math.BigDecimal;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CalificacionRequestDTO {

    private Integer puntuacion;

    private String comentario;

    public record Resena(
            Long id,
            String autor,
            String autorIniciales,
            String oferta,
            Integer puntuacion,
            String comentario,
            String fecha
    ) {
    }

    public record Resumen(BigDecimal promedio, long total, List<Integer> distribucion, List<Resena> resenas) {
    }

    public record ItemRanking(
            String tipo,
            Long id,
            String nombre,
            String iniciales,
            boolean tieneImagen,
            String rubro,
            BigDecimal promedio,
            long total
    ) {
    }

    public record PorCalificar(Long idTrabajo, Long idPostulacion, String titulo, TrabajoDTO.Persona contraparte) {
    }

    public record Mio(BigDecimal promedio, long total, List<PorCalificar> porCalificar, List<Resena> recibidas) {
    }
}
