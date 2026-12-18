package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.PiezaArchivo;

public interface PiezaArchivoRepository extends JpaRepository<PiezaArchivo, Long> {

    List<PiezaArchivo> findByPiezaIdOrderByOrdenAscIdAsc(Long idPieza);

    List<PiezaArchivo> findByPiezaIdInOrderByOrdenAscIdAsc(Collection<Long> idsPieza);

    long countByPiezaId(Long idPieza);
}
