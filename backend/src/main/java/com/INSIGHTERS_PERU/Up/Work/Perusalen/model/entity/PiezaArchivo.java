package com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity;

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

/** Imagen o video extra de una pieza del portafolio (la portada sigue en la pieza). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "pieza_archivo")
public class PiezaArchivo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_pieza_archivo")
    private Long id;

    @ManyToOne
    @JoinColumn(name = "id_pieza_portafolio", nullable = false)
    private PiezaPortafolio pieza;

    @Column(name = "archivo_key", nullable = false, length = 1000)
    private String archivoKey;

    @Column(name = "archivo_nombre", length = 255)
    private String archivoNombre;

    @Column(name = "content_type", length = 150)
    private String contentType;

    @Column(name = "orden", nullable = false)
    private Integer orden;
}
