package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Trabajo;

public interface TrabajoRepository extends JpaRepository<Trabajo, Long> {

    Optional<Trabajo> findByPostulacionId(Long idPostulacion);

    List<Trabajo> findByEmpleadoIdOrderByFechaInicioDesc(Long idEmpleado);

    List<Trabajo> findByEmpleadorIdOrderByFechaInicioDesc(Long idEmpleador);

    Optional<Trabajo> findFirstByOfertaId(Long idOferta);
}
