package com.INSIGHTERS_PERU.Up.Work.Perusalen.controller;

import java.math.BigDecimal;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.ContratoDTO;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.response.ApiResponse;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.security.JwtUtil;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.service.ContratoService;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/contratos")
@RequiredArgsConstructor
public class ContratoController {

    private final ContratoService contratoService;
    private final JwtUtil jwtUtil;

    @GetMapping("/comision")
    public ResponseEntity<ApiResponse<ContratoDTO.Comision>> comision(@RequestParam BigDecimal monto) {
        return ok("Comisión", contratoService.calcular(monto));
    }

    @GetMapping("/postulaciones/{idPostulacion}")
    public ResponseEntity<ApiResponse<ContratoDTO.Detalle>> actual(@PathVariable Long idPostulacion, HttpServletRequest request) {
        return ok("Contrato", contratoService.actual(idPostulacion, id(request)));
    }

    @PostMapping("/postulaciones/{idPostulacion}")
    public ResponseEntity<ApiResponse<ContratoDTO.Detalle>> proponer(@PathVariable Long idPostulacion,
            @RequestBody ContratoDTO.Propuesta body, HttpServletRequest request) {
        return ok("Propuesta de contrato enviada", contratoService.proponer(idPostulacion, id(request), body, ip(request)));
    }

    @GetMapping("/{idContrato}")
    public ResponseEntity<ApiResponse<ContratoDTO.Detalle>> ver(@PathVariable Long idContrato, HttpServletRequest request) {
        return ok("Contrato", contratoService.ver(idContrato, id(request)));
    }

    @PutMapping("/{idContrato}/aceptar")
    public ResponseEntity<ApiResponse<ContratoDTO.Detalle>> aceptar(@PathVariable Long idContrato,
            @RequestBody ContratoDTO.Firma body, HttpServletRequest request) {
        return ok("Contrato firmado", contratoService.aceptar(idContrato, id(request), body, ip(request)));
    }

    @PutMapping("/{idContrato}/rechazar")
    public ResponseEntity<ApiResponse<ContratoDTO.Detalle>> rechazar(@PathVariable Long idContrato,
            @RequestBody(required = false) ContratoDTO.Firma body, HttpServletRequest request) {
        return ok("Contrato rechazado", contratoService.rechazar(idContrato, id(request), body));
    }

    @PutMapping("/{idContrato}/cancelar")
    public ResponseEntity<ApiResponse<ContratoDTO.Detalle>> cancelar(@PathVariable Long idContrato, HttpServletRequest request) {
        return ok("Propuesta cancelada", contratoService.cancelar(idContrato, id(request)));
    }

    @PostMapping("/{idContrato}/pagar")
    public ResponseEntity<ApiResponse<ContratoDTO.Detalle>> pagar(@PathVariable Long idContrato,
            @RequestBody(required = false) ContratoDTO.PagoRequest body, HttpServletRequest request) {
        return ok("Pago recibido", contratoService.pagar(idContrato, id(request), body));
    }

    private Long id(HttpServletRequest request) {
        return jwtUtil.getIdFromRequest(request);
    }

    static String ip(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return xff.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private <T> ResponseEntity<ApiResponse<T>> ok(String mensaje, T data) {
        return ResponseEntity.ok(new ApiResponse<>(mensaje, data));
    }
}
