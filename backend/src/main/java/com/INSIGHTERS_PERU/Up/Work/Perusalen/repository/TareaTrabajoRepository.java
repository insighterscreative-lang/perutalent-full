package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.TareaTrabajo;

public interface TareaTrabajoRepository extends JpaRepository<TareaTrabajo, Long> {

    List<TareaTrabajo> findByTrabajoIdOrderByOrdenAscIdAsc(Long idTrabajo);
}
