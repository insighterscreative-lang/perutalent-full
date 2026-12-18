package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.UsuarioEmpleador;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.NegocioActivo;

public interface UsuarioEmpleadorRepository extends JpaRepository<UsuarioEmpleador, Long> {

    List<UsuarioEmpleador> findByUsuarioIdOrderByIdAsc(Long idUsuario);

    Optional<UsuarioEmpleador> findByIdAndUsuarioId(Long id, Long idUsuario);

    /**
     * Negocio con el que la persona está actuando ahora (cabecera X-Negocio).
     * Si no se indica, se usa su primer negocio.
     */
    default Optional<UsuarioEmpleador> findByUsuarioId(Long idUsuario) {
        Long idNegocio = NegocioActivo.idSolicitado();
        if (idNegocio != null) {
            return findByIdAndUsuarioId(idNegocio, idUsuario);
        }
        return findByUsuarioIdOrderByIdAsc(idUsuario).stream().findFirst();
    }

    boolean existsByUsuarioId(Long idUsuario);

    long countByUsuarioId(Long idUsuario);

    boolean existsByNumDoc(String numDoc);
}
