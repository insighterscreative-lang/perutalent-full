package com.INSIGHTERS_PERU.Up.Work.Perusalen.controller;

import java.util.List;

import org.springframework.core.io.InputStreamResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.PerfilExtraDTO;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.response.ApiResponse;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.security.JwtUtil;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.service.PerfilExtraService;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.service.S3StorageService;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.service.TrabajoService;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.DescargaArchivo;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/perfil")
@RequiredArgsConstructor
public class PerfilExtraController {

    private final PerfilExtraService service;
    private final S3StorageService s3StorageService;
    private final JwtUtil jwtUtil;

    @GetMapping("/experiencias")
    public ResponseEntity<ApiResponse<List<PerfilExtraDTO.Experiencia>>> misExperiencias(HttpServletRequest request) {
        return ok(service.experienciasDeUsuario(id(request)));
    }

    @PostMapping("/experiencias")
    public ResponseEntity<ApiResponse<PerfilExtraDTO.Experiencia>> crearExperiencia(
            @RequestBody PerfilExtraDTO.ExperienciaRequest body, HttpServletRequest request) {
        return ok(service.guardarExperiencia(id(request), null, body));
    }

    @PutMapping("/experiencias/{idExperiencia}")
    public ResponseEntity<ApiResponse<PerfilExtraDTO.Experiencia>> editarExperiencia(
            @PathVariable Long idExperiencia, @RequestBody PerfilExtraDTO.ExperienciaRequest body, HttpServletRequest request) {
        return ok(service.guardarExperiencia(id(request), idExperiencia, body));
    }

    @DeleteMapping("/experiencias/{idExperiencia}")
    public ResponseEntity<ApiResponse<Void>> eliminarExperiencia(@PathVariable Long idExperiencia, HttpServletRequest request) {
        service.eliminarExperiencia(id(request), idExperiencia);
        return ok(null);
    }

    @GetMapping("/empleados/{idEmpleado}/experiencias")
    public ResponseEntity<ApiResponse<List<PerfilExtraDTO.Experiencia>>> experienciasPublicas(@PathVariable Long idEmpleado) {
        return ok(service.experienciasDeEmpleado(idEmpleado));
    }

    @GetMapping("/certificados")
    public ResponseEntity<ApiResponse<List<PerfilExtraDTO.CertificadoItem>>> misCertificados(HttpServletRequest request) {
        return ok(service.certificadosDeUsuario(id(request)));
    }

    @PostMapping(value = "/certificados", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<PerfilExtraDTO.CertificadoItem>> crearCertificado(
            @RequestParam("nombre") String nombre,
            @RequestParam("institucion") String institucion,
            @RequestParam(value = "fechaEmision", required = false) String fechaEmision,
            @RequestParam(value = "enlaceVerificacion", required = false) String enlaceVerificacion,
            @RequestParam(value = "archivo", required = false) MultipartFile archivo,
            HttpServletRequest request) {
        return ok(service.guardarCertificado(id(request), null, nombre, institucion, fechaEmision, enlaceVerificacion, archivo));
    }

    @PutMapping(value = "/certificados/{idCertificado}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<PerfilExtraDTO.CertificadoItem>> editarCertificado(
            @PathVariable Long idCertificado,
            @RequestParam("nombre") String nombre,
            @RequestParam("institucion") String institucion,
            @RequestParam(value = "fechaEmision", required = false) String fechaEmision,
            @RequestParam(value = "enlaceVerificacion", required = false) String enlaceVerificacion,
            @RequestParam(value = "archivo", required = false) MultipartFile archivo,
            HttpServletRequest request) {
        return ok(service.guardarCertificado(id(request), idCertificado, nombre, institucion, fechaEmision, enlaceVerificacion, archivo));
    }

    @DeleteMapping("/certificados/{idCertificado}")
    public ResponseEntity<ApiResponse<Void>> eliminarCertificado(@PathVariable Long idCertificado, HttpServletRequest request) {
        service.eliminarCertificado(id(request), idCertificado);
        return ok(null);
    }

    @GetMapping("/empleados/{idEmpleado}/certificados")
    public ResponseEntity<ApiResponse<List<PerfilExtraDTO.CertificadoItem>>> certificadosPublicos(@PathVariable Long idEmpleado) {
        return ok(service.certificadosDeEmpleado(idEmpleado));
    }

    @GetMapping("/certificados/{idCertificado}/archivo")
    public ResponseEntity<InputStreamResource> archivoCertificado(@PathVariable Long idCertificado) {
        return descargar(service.archivoCertificado(idCertificado));
    }

    @GetMapping("/portafolio")
    public ResponseEntity<ApiResponse<List<PerfilExtraDTO.Pieza>>> miPortafolio(HttpServletRequest request) {
        return ok(service.portafolioDeUsuario(id(request)));
    }

    @PostMapping(value = "/portafolio", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<PerfilExtraDTO.Pieza>> crearPieza(
            @RequestParam("titulo") String titulo,
            @RequestParam(value = "descripcion", required = false) String descripcion,
            @RequestParam(value = "idCategoria", required = false) Long idCategoria,
            @RequestParam(value = "enlace", required = false) String enlace,
            @RequestParam(value = "archivo", required = false) MultipartFile archivo,
            HttpServletRequest request) {
        return ok(service.guardarPieza(id(request), null, titulo, descripcion, idCategoria, enlace, archivo));
    }

    @PutMapping(value = "/portafolio/{idPieza}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<PerfilExtraDTO.Pieza>> editarPieza(
            @PathVariable Long idPieza,
            @RequestParam("titulo") String titulo,
            @RequestParam(value = "descripcion", required = false) String descripcion,
            @RequestParam(value = "idCategoria", required = false) Long idCategoria,
            @RequestParam(value = "enlace", required = false) String enlace,
            @RequestParam(value = "archivo", required = false) MultipartFile archivo,
            HttpServletRequest request) {
        return ok(service.guardarPieza(id(request), idPieza, titulo, descripcion, idCategoria, enlace, archivo));
    }

    @PostMapping("/portafolio/desde-entrega/{idEntrega}")
    public ResponseEntity<ApiResponse<PerfilExtraDTO.Pieza>> desdeEntrega(@PathVariable Long idEntrega, HttpServletRequest request) {
        return ok(service.piezaDesdeEntrega(id(request), idEntrega));
    }

    @DeleteMapping("/portafolio/{idPieza}")
    public ResponseEntity<ApiResponse<Void>> eliminarPieza(@PathVariable Long idPieza, HttpServletRequest request) {
        service.eliminarPieza(id(request), idPieza);
        return ok(null);
    }

    @GetMapping("/empleados/{idEmpleado}/portafolio")
    public ResponseEntity<ApiResponse<List<PerfilExtraDTO.Pieza>>> portafolioEmpleado(@PathVariable Long idEmpleado) {
        return ok(service.portafolioDeEmpleado(idEmpleado));
    }

    @GetMapping("/empleadores/{idEmpleador}/portafolio")
    public ResponseEntity<ApiResponse<List<PerfilExtraDTO.Pieza>>> portafolioEmpleador(@PathVariable Long idEmpleador) {
        return ok(service.portafolioDeEmpleador(idEmpleador));
    }

    @PostMapping(value = "/portafolio/{idPieza}/medios", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<PerfilExtraDTO.Pieza>> agregarMedio(
            @PathVariable Long idPieza,
            @RequestParam("archivo") MultipartFile archivo,
            HttpServletRequest request) {
        return ok(service.agregarMedio(id(request), idPieza, archivo));
    }

    @DeleteMapping("/portafolio/{idPieza}/medios/{idMedio}")
    public ResponseEntity<ApiResponse<PerfilExtraDTO.Pieza>> quitarMedio(
            @PathVariable Long idPieza, @PathVariable Long idMedio, HttpServletRequest request) {
        return ok(service.quitarMedio(id(request), idPieza, idMedio));
    }

    @GetMapping("/portafolio/{idPieza}/medios/{idMedio}/archivo")
    public ResponseEntity<InputStreamResource> archivoMedio(@PathVariable Long idPieza, @PathVariable Long idMedio) {
        return descargar(service.archivoMedio(idPieza, idMedio));
    }

    @GetMapping("/portafolio/{idPieza}/archivo")
    public ResponseEntity<InputStreamResource> archivoPieza(@PathVariable Long idPieza) {
        return descargar(service.archivoPieza(idPieza));
    }

    private ResponseEntity<InputStreamResource> descargar(TrabajoService.ArchivoDescarga a) {
        return DescargaArchivo.responder(s3StorageService, a.key(), a.nombre(), a.contentType());
    }

    private Long id(HttpServletRequest request) {
        return jwtUtil.getIdFromRequest(request);
    }

    private <T> ResponseEntity<ApiResponse<T>> ok(T data) {
        return ResponseEntity.ok(new ApiResponse<>("Operación realizada", data));
    }
}
