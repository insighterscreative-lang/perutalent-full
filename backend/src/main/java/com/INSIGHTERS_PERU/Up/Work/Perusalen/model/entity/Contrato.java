package com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@Entity
@Table(name = "contrato")
public class Contrato {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_contrato")
    private Long id;

    @ManyToOne
    @JoinColumn(name = "id_postulacion", nullable = false)
    private Postulacion postulacion;

    @ManyToOne
    @JoinColumn(name = "id_empleador", nullable = false)
    private UsuarioEmpleador empleador;

    @ManyToOne
    @JoinColumn(name = "id_empleado", nullable = false)
    private UsuarioEmpleado empleado;

    @Column(name = "codigo", nullable = false, length = 30)
    private String codigo;

    @Column(name = "estado", nullable = false, length = 20)
    private String estado;

    @Column(name = "monto", nullable = false)
    private BigDecimal monto;

    @Column(name = "comision_pct", nullable = false)
    private BigDecimal comisionPct;

    @Column(name = "comision", nullable = false)
    private BigDecimal comision;

    @Column(name = "monto_freelancer", nullable = false)
    private BigDecimal montoFreelancer;

    @Column(name = "fecha_inicio", nullable = false)
    private LocalDate fechaInicio;

    @Column(name = "fecha_fin", nullable = false)
    private LocalDate fechaFin;

    @Column(name = "entregables", nullable = false, length = 3000)
    private String entregables;

    @Column(name = "modalidad", nullable = false, length = 20)
    private String modalidad;

    @Column(name = "direccion", length = 300)
    private String direccion;

    @Column(name = "referencia", length = 300)
    private String referencia;

    @Column(name = "version_terminos", nullable = false, length = 20)
    private String versionTerminos;

    @Column(name = "fecha_propuesta", nullable = false)
    private LocalDateTime fechaPropuesta;

    @Column(name = "ip_empresa", length = 60)
    private String ipEmpresa;

    @Column(name = "fecha_firma_freelancer")
    private LocalDateTime fechaFirmaFreelancer;

    @Column(name = "ip_freelancer", length = 60)
    private String ipFreelancer;

    @Column(name = "motivo_rechazo", length = 500)
    private String motivoRechazo;

    @Column(name = "fecha_cierre")
    private LocalDateTime fechaCierre;
}
