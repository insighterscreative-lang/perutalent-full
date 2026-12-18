package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Contrato;

public interface ContratoRepository extends JpaRepository<Contrato, Long> {

    Optional<Contrato> findFirstByPostulacionIdOrderByIdDesc(Long idPostulacion);

    List<Contrato> findByPostulacionIdOrderByIdDesc(Long idPostulacion);

    Optional<Contrato> findFirstByPostulacionIdAndEstadoOrderByIdDesc(Long idPostulacion, String estado);
}
