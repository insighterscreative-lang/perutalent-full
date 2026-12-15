package com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "certificado")
public class Certificado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_certificado")
    private Long id;

    @ManyToOne
    @JoinColumn(name = "id_empleado", nullable = false)
    private UsuarioEmpleado empleado;

    @Column(name = "nombre", nullable = false, length = 150)
    private String nombre;

    @Column(name = "institucion", nullable = false, length = 150)
    private String institucion;

    @Column(name = "fecha_emision")
    private LocalDate fechaEmision;

    @Column(name = "enlace_verificacion", length = 500)
    private String enlaceVerificacion;

    @Column(name = "archivo_key", length = 1000)
    private String archivoKey;

    @Column(name = "archivo_nombre", length = 255)
    private String archivoNombre;

    @Column(name = "content_type", length = 150)
    private String contentType;
}
