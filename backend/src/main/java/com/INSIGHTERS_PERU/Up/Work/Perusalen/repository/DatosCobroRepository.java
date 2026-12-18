package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.DatosCobro;

public interface DatosCobroRepository extends JpaRepository<DatosCobro, Long> {

    Optional<DatosCobro> findByUsuarioId(Long idUsuario);
}
