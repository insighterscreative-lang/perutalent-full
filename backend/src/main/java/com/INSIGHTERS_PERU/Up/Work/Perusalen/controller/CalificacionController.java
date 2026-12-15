package com.INSIGHTERS_PERU.Up.Work.Perusalen.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.CalificacionRequestDTO;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.response.ApiResponse;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.security.JwtUtil;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.service.CalificacionService;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/calificaciones")
@RequiredArgsConstructor
public class CalificacionController {

    private final CalificacionService calificacionService;
    private final JwtUtil jwtUtil;

    @PostMapping("/trabajos/{idTrabajo}")
    public ResponseEntity<ApiResponse<CalificacionRequestDTO.Resena>> calificar(
            @PathVariable Long idTrabajo,
            @RequestBody CalificacionRequestDTO body,
            HttpServletRequest request
    ) {
        return ResponseEntity.ok(new ApiResponse<>("Calificación enviada",
                calificacionService.calificar(idTrabajo, jwtUtil.getIdFromRequest(request), body)));
    }

    @GetMapping("/mias")
    public ResponseEntity<ApiResponse<CalificacionRequestDTO.Mio>> mias(HttpServletRequest request) {
        return ResponseEntity.ok(new ApiResponse<>("Calificaciones obtenidas",
                calificacionService.mio(jwtUtil.getIdFromRequest(request))));
    }

    @GetMapping("/ranking")
    public ResponseEntity<ApiResponse<List<CalificacionRequestDTO.ItemRanking>>> ranking(
            @RequestParam(defaultValue = "EMPLEADORES") String tipo,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String rubro,
            @RequestParam(defaultValue = "MEJOR") String orden
    ) {
        return ResponseEntity.ok(new ApiResponse<>("Ranking obtenido", calificacionService.ranking(tipo, q, rubro, orden)));
    }

    @GetMapping("/empleados/{idEmpleado}")
    public ResponseEntity<ApiResponse<CalificacionRequestDTO.Resumen>> empleado(@PathVariable Long idEmpleado) {
        return ResponseEntity.ok(new ApiResponse<>("Calificaciones obtenidas", calificacionService.resumenEmpleado(idEmpleado)));
    }

    @GetMapping("/empleadores/{idEmpleador}")
    public ResponseEntity<ApiResponse<CalificacionRequestDTO.Resumen>> empleador(@PathVariable Long idEmpleador) {
        return ResponseEntity.ok(new ApiResponse<>("Calificaciones obtenidas", calificacionService.resumenEmpleador(idEmpleador)));
    }
}
