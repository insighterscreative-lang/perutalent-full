package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.InfraccionContacto;

public interface InfraccionContactoRepository extends JpaRepository<InfraccionContacto, Long> {

    long countByUsuarioId(Long idUsuario);

    List<InfraccionContacto> findByUsuarioIdOrderByFechaAsc(Long idUsuario);
}
