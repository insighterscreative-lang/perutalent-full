package com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Cuenta donde Pacta transfiere al freelancer lo que ganó. */
@Data
@NoArgsConstructor
@Entity
@Table(name = "datos_cobro")
public class DatosCobro {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_datos_cobro")
    private Long id;

    @OneToOne
    @JoinColumn(name = "id_usuario", nullable = false, unique = true)
    private Usuario usuario;

    @Column(name = "metodo", nullable = false, length = 20)
    private String metodo;

    @Column(name = "banco", length = 60)
    private String banco;

    @Column(name = "numero", nullable = false, length = 40)
    private String numero;

    @Column(name = "cci", length = 40)
    private String cci;

    @Column(name = "titular", nullable = false, length = 150)
    private String titular;

    @Column(name = "documento_titular", length = 20)
    private String documentoTitular;

    @Column(name = "fecha_actualizacion", nullable = false)
    private LocalDateTime fechaActualizacion;
}
