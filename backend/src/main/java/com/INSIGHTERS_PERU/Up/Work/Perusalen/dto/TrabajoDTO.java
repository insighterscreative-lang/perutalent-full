package com.INSIGHTERS_PERU.Up.Work.Perusalen.dto;

import java.math.BigDecimal;
import java.util.List;

public final class TrabajoDTO {

    private TrabajoDTO() {
    }

    public record Persona(
            String tipo,
            Long id,
            String nombre,
            String iniciales,
            boolean tieneImagen
    ) {
    }

    public record ItemBandeja(
            Long idPostulacion,
            Long idTrabajo,
            String titulo,
            Persona contraparte,
            String estado,
            String ultimoMensaje,
            String fechaUltimo,
            long noLeidos
    ) {
    }

    public record OfertaResumen(
            Long idOferta,
            String titulo,
            String descripcion,
            String tareasEspecificas,
            String categoria,
            String modalidad,
            String distrito,
            BigDecimal monto,
            String duracion,
            String experiencia,
            String fechaPublicacion,
            String fechaTerminoPostulacion,
            String estadoOferta,
            List<String> habilidades,
            Persona empresa
    ) {
    }

    public record Tarea(Long id, String texto, boolean hecha) {
    }

    public record Archivo(
            Long id,
            String nombre,
            String contentType,
            Long tamano,
            String fecha,
            String autor,
            boolean mio
    ) {
    }

    public record Entrega(
            Long id,
            String descripcion,
            String estado,
            String comentario,
            String fecha,
            String fechaRevision,
            List<Archivo> archivos
    ) {
    }

    public record Pago(
            Long id,
            Long idTrabajo,
            Long idPostulacion,
            String titulo,
            String contraparte,
            BigDecimal monto,
            String estado,
            String fechaRegistro,
            String fechaLiberacion,
            BigDecimal montoTotal,
            BigDecimal comision,
            BigDecimal comisionPct
    ) {
    }

    public record Actividad(String descripcion, String autor, String fecha) {
    }

    public record Detalle(
            Long idPostulacion,
            Long idTrabajo,
            String rol,
            String estado,
            OfertaResumen oferta,
            Persona contraparte,
            Persona empleado,
            String fechaInicio,
            String fechaFin,
            List<Tarea> tareas,
            List<Entrega> entregas,
            List<Archivo> archivos,
            Pago pago,
            List<Actividad> actividad,
            boolean puedeCalificar,
            boolean yaCalifico,
            String estadoContrato
    ) {
    }

    public record Mensaje(
            Long id,
            String texto,
            boolean mio,
            String autor,
            String fecha,
            Long idArchivo,
            String archivoNombre,
            Long archivoTamano
    ) {
    }

    public record ResumenPagos(
            BigDecimal pendiente,
            BigDecimal liberado,
            BigDecimal total,
            List<Pago> pagos
    ) {
    }

    public record CambiosRequest(String comentario) {
    }

    public record TareaRequest(Boolean hecha, String texto) {
    }

    public record MensajeRequest(String texto) {
    }
}
