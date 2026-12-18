package com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity;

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
@Table(name = "infraccion_contacto")
public class InfraccionContacto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_infraccion")
    private Long id;

    @ManyToOne
    @JoinColumn(name = "id_usuario", nullable = false)
    private Usuario usuario;

    @Column(name = "id_postulacion")
    private Long idPostulacion;

    @Column(name = "lugar", nullable = false, length = 30)
    private String lugar;

    @Column(name = "motivo", nullable = false, length = 80)
    private String motivo;

    @Column(name = "texto", length = 600)
    private String texto;

    @Column(name = "fecha", nullable = false)
    private LocalDateTime fecha;
}
