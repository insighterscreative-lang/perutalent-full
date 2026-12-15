package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.ExperienciaLaboral;

public interface ExperienciaLaboralRepository extends JpaRepository<ExperienciaLaboral, Long> {

    List<ExperienciaLaboral> findByEmpleadoIdOrderByActualDescFechaInicioDesc(Long idEmpleado);
}
