package com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "pago_trabajo")
public class PagoTrabajo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_pago_trabajo")
    private Long id;

    @OneToOne
    @JoinColumn(name = "id_trabajo", nullable = false, unique = true)
    private Trabajo trabajo;

    @Column(name = "monto", nullable = false)
    private BigDecimal monto;

    @Column(name = "estado", nullable = false, length = 30)
    private String estado;

    @Column(name = "fecha_registro", nullable = false)
    private LocalDateTime fechaRegistro;

    @Column(name = "fecha_liberacion")
    private LocalDateTime fechaLiberacion;

    @Column(name = "comision_pct")
    private BigDecimal comisionPct;

    @Column(name = "comision")
    private BigDecimal comision;

    @Column(name = "monto_freelancer")
    private BigDecimal montoFreelancer;

    @Column(name = "culqi_charge_id", length = 100)
    private String culqiChargeId;

    @Column(name = "fecha_pago")
    private LocalDateTime fechaPago;

    @Column(name = "fecha_aprobacion")
    private LocalDateTime fechaAprobacion;

    @Column(name = "referencia_transferencia", length = 200)
    private String referenciaTransferencia;
}
