package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.ArchivoTrabajo;

public interface ArchivoTrabajoRepository extends JpaRepository<ArchivoTrabajo, Long> {

    List<ArchivoTrabajo> findByTrabajoIdOrderByFechaDescIdDesc(Long idTrabajo);

    List<ArchivoTrabajo> findByEntregaIdOrderByIdAsc(Long idEntrega);
}
