package com.INSIGHTERS_PERU.Up.Work.Perusalen.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.BusquedaDTO;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.response.ApiResponse;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.service.BusquedaService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/buscar")
@RequiredArgsConstructor
public class BusquedaController {

    private final BusquedaService busquedaService;

    @GetMapping("/empleados")
    public ResponseEntity<ApiResponse<List<BusquedaDTO.Perfil>>> empleados(@RequestParam(defaultValue = "") String q) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean visitante = auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken;
        return ResponseEntity.ok(new ApiResponse<>("Resultados", busquedaService.empleados(q, visitante)));
    }

    @GetMapping("/empleadores")
    public ResponseEntity<ApiResponse<List<BusquedaDTO.Perfil>>> empleadores(@RequestParam(defaultValue = "") String q) {
        return ResponseEntity.ok(new ApiResponse<>("Resultados", busquedaService.empleadores(q)));
    }
}
