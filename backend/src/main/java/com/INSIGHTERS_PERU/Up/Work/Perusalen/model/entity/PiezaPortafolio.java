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
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "pieza_portafolio")
public class PiezaPortafolio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_pieza_portafolio")
    private Long id;

    @ManyToOne
    @JoinColumn(name = "id_usuario", nullable = false)
    private Usuario usuario;

    @Column(name = "titulo", nullable = false, length = 150)
    private String titulo;

    @Column(name = "descripcion", length = 1000)
    private String descripcion;

    @ManyToOne
    @JoinColumn(name = "id_categoria")
    private CategoriasTrabajos categoria;

    @Column(name = "tipo", nullable = false, length = 20)
    private String tipo;

    @Column(name = "enlace", length = 1000)
    private String enlace;

    @Column(name = "plataforma", length = 20)
    private String plataforma;

    @Column(name = "archivo_key", length = 1000)
    private String archivoKey;

    @Column(name = "archivo_nombre", length = 255)
    private String archivoNombre;

    @Column(name = "content_type", length = 150)
    private String contentType;

    @ManyToOne
    @JoinColumn(name = "id_trabajo")
    private Trabajo trabajo;

    @Column(name = "fecha", nullable = false)
    private LocalDateTime fecha;
}
