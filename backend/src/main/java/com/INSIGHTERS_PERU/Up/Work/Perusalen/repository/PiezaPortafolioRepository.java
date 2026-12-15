package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.PiezaPortafolio;

public interface PiezaPortafolioRepository extends JpaRepository<PiezaPortafolio, Long> {

    List<PiezaPortafolio> findByUsuarioIdOrderByFechaDescIdDesc(Long idUsuario);
}
