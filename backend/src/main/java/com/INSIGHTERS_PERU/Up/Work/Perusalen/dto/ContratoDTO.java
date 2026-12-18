package com.INSIGHTERS_PERU.Up.Work.Perusalen.dto;

import java.math.BigDecimal;
import java.util.List;

public final class ContratoDTO {

    private ContratoDTO() {}

    public record Propuesta(
            BigDecimal monto,
            String fechaInicio,
            String fechaFin,
            String entregables,
            String modalidad,
            String direccion,
            String referencia,
            Boolean aceptaTerminos
    ) {}

    public record Firma(Boolean aceptaTerminos, String motivo) {}

    public record PagoRequest(String tokenId) {}

    public record Detalle(
            Long id,
            String codigo,
            String estado,
            String rol,
            Long idPostulacion,
            String tituloOferta,
            String empresa,
            String empresaRazonSocial,
            String empresaDocumento,
            String freelancer,
            String freelancerDocumento,
            BigDecimal monto,
            BigDecimal comisionPct,
            BigDecimal comision,
            BigDecimal montoFreelancer,
            String fechaInicio,
            String fechaFin,
            String entregables,
            String modalidad,
            String direccion,
            String referencia,
            String fechaPropuesta,
            String fechaFirmaFreelancer,
            String motivoRechazo,
            String versionTerminos,
            List<String> clausulas,
            String estadoPago,
            boolean pagoSimulado
    ) {}

    public record Comision(BigDecimal monto, BigDecimal porcentaje, BigDecimal comision, BigDecimal montoFreelancer) {}
}
