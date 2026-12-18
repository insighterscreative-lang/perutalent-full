package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.PagoTrabajo;

public interface PagoTrabajoRepository extends JpaRepository<PagoTrabajo, Long> {

    Optional<PagoTrabajo> findByTrabajoId(Long idTrabajo);

    java.util.List<PagoTrabajo> findAllByOrderByIdDesc();
}
