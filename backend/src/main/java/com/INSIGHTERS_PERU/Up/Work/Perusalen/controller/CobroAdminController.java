package com.INSIGHTERS_PERU.Up.Work.Perusalen.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.response.ApiResponse;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.security.JwtUtil;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.service.CobroAdminService;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
public class CobroAdminController {

    private final CobroAdminService service;
    private final JwtUtil jwtUtil;

    @GetMapping("/cobros/mis-datos")
    public ResponseEntity<ApiResponse<Map<String, Object>>> misDatos(HttpServletRequest r) {
        return ResponseEntity.ok(new ApiResponse<>("Datos de cobro", service.misDatos(jwtUtil.getIdFromRequest(r))));
    }

    @PutMapping("/cobros/mis-datos")
    public ResponseEntity<ApiResponse<Map<String, Object>>> guardar(@RequestBody Map<String, String> body, HttpServletRequest r) {
        return ResponseEntity.ok(new ApiResponse<>("Datos de cobro guardados", service.guardar(jwtUtil.getIdFromRequest(r), body)));
    }

    @GetMapping("/admin/acceso")
    public ResponseEntity<ApiResponse<Boolean>> acceso(HttpServletRequest r) {
        return ResponseEntity.ok(new ApiResponse<>("Acceso", service.esAdmin(jwtUtil.getIdFromRequest(r))));
    }

    @GetMapping("/admin/panel")
    public ResponseEntity<ApiResponse<Map<String, Object>>> panel(HttpServletRequest r) {
        return ResponseEntity.ok(new ApiResponse<>("Panel", service.panel(jwtUtil.getIdFromRequest(r))));
    }

    @PutMapping("/admin/pagos/{idPago}/transferido")
    public ResponseEntity<ApiResponse<Map<String, Object>>> transferido(@PathVariable Long idPago,
            @RequestBody Map<String, String> body, HttpServletRequest r) {
        return ResponseEntity.ok(new ApiResponse<>("Pago marcado como transferido",
                service.marcarTransferido(jwtUtil.getIdFromRequest(r), idPago, body.get("referencia"))));
    }

    @PutMapping("/admin/usuarios/{idCuenta}/reactivar")
    public ResponseEntity<ApiResponse<Void>> reactivar(@PathVariable Long idCuenta, HttpServletRequest r) {
        service.reactivar(jwtUtil.getIdFromRequest(r), idCuenta);
        return ResponseEntity.ok(new ApiResponse<>("Cuenta reactivada", null));
    }
}
