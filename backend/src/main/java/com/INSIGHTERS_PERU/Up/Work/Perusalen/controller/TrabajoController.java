package com.INSIGHTERS_PERU.Up.Work.Perusalen.controller;

import java.util.List;

import org.springframework.core.io.InputStreamResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.springframework.http.HttpStatus;
import jakarta.servlet.http.HttpServletResponse;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.TrabajoDTO;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.response.ApiResponse;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.security.JwtUtil;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.service.ChatEnVivoService;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.service.S3StorageService;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.service.TrabajoService;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.DescargaArchivo;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/trabajos")
@RequiredArgsConstructor
public class TrabajoController {

    private final TrabajoService trabajoService;
    private final S3StorageService s3StorageService;
    private final JwtUtil jwtUtil;
    private final ChatEnVivoService chatEnVivo;

    @GetMapping
    public ResponseEntity<ApiResponse<List<TrabajoDTO.ItemBandeja>>> bandeja(HttpServletRequest request) {
        return ok("Trabajos obtenidos", trabajoService.bandeja(id(request)));
    }

    @GetMapping("/no-leidos")
    public ResponseEntity<ApiResponse<Long>> noLeidos(HttpServletRequest request) {
        return ok("Conversaciones sin leer", trabajoService.conversacionesConNoLeidos(id(request)));
    }

    @GetMapping("/pagos")
    public ResponseEntity<ApiResponse<TrabajoDTO.ResumenPagos>> pagos(HttpServletRequest request) {
        return ok("Pagos obtenidos", trabajoService.pagos(id(request)));
    }

    @GetMapping("/postulaciones/{idPostulacion}")
    public ResponseEntity<ApiResponse<TrabajoDTO.Detalle>> detalle(@PathVariable Long idPostulacion, HttpServletRequest request) {
        return ok("Trabajo obtenido", trabajoService.detalle(idPostulacion, id(request)));
    }

    @PutMapping("/postulaciones/{idPostulacion}/contratar")
    public ResponseEntity<ApiResponse<TrabajoDTO.Detalle>> contratar(@PathVariable Long idPostulacion, HttpServletRequest request) {
        return ok("Contratación registrada", trabajoService.contratar(idPostulacion, id(request)));
    }

    @GetMapping("/postulaciones/{idPostulacion}/mensajes")
    public ResponseEntity<ApiResponse<List<TrabajoDTO.Mensaje>>> mensajes(@PathVariable Long idPostulacion, HttpServletRequest request) {
        return ok("Mensajes obtenidos", trabajoService.mensajes(idPostulacion, id(request)));
    }

    @PostMapping(value = "/postulaciones/{idPostulacion}/mensajes", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<TrabajoDTO.Mensaje>> enviar(
            @PathVariable Long idPostulacion,
            @RequestParam(value = "texto", required = false) String texto,
            @RequestParam(value = "archivo", required = false) MultipartFile archivo,
            HttpServletRequest request
    ) {
        return ok("Mensaje enviado", trabajoService.enviarMensaje(idPostulacion, id(request), texto, archivo));
    }

    @PostMapping("/postulaciones/{idPostulacion}/escribiendo")
    public ResponseEntity<Void> escribiendo(@PathVariable Long idPostulacion, HttpServletRequest request) {
        trabajoService.escribiendo(idPostulacion, id(request));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/en-vivo/ticket")
    public ResponseEntity<ApiResponse<String>> ticketEnVivo(HttpServletRequest request) {
        return ok("Ticket", chatEnVivo.crearTicket(id(request)));
    }

    @GetMapping(value = "/en-vivo", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter enVivo(@RequestParam("ticket") String ticket, HttpServletResponse response) {
        Long idUsuario = chatEnVivo.usarTicket(ticket);
        if (idUsuario == null) {
            response.setStatus(HttpStatus.UNAUTHORIZED.value());
            SseEmitter cerrado = new SseEmitter(0L);
            cerrado.complete();
            return cerrado;
        }
        response.setHeader("Cache-Control", "no-cache");
        response.setHeader("X-Accel-Buffering", "no");
        return chatEnVivo.conectar(idUsuario);
    }

    @GetMapping("/mensajes/{idMensaje}/archivo")
    public ResponseEntity<InputStreamResource> archivoMensaje(@PathVariable Long idMensaje, HttpServletRequest request) {
        TrabajoService.ArchivoDescarga a = trabajoService.archivoMensaje(idMensaje, id(request));
        return DescargaArchivo.responder(s3StorageService, a.key(), a.nombre(), a.contentType());
    }

    @PostMapping("/{idTrabajo}/tareas")
    public ResponseEntity<ApiResponse<TrabajoDTO.Tarea>> agregarTarea(
            @PathVariable Long idTrabajo,
            @RequestBody TrabajoDTO.TareaRequest body,
            HttpServletRequest request
    ) {
        return ok("Tarea agregada", trabajoService.agregarTarea(idTrabajo, id(request), body));
    }

    @PatchMapping("/tareas/{idTarea}")
    public ResponseEntity<ApiResponse<TrabajoDTO.Tarea>> actualizarTarea(
            @PathVariable Long idTarea,
            @RequestBody TrabajoDTO.TareaRequest body,
            HttpServletRequest request
    ) {
        return ok("Tarea actualizada", trabajoService.actualizarTarea(idTarea, id(request), body));
    }

    @PostMapping(value = "/{idTrabajo}/entregas", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<TrabajoDTO.Detalle>> entregar(
            @PathVariable Long idTrabajo,
            @RequestParam("descripcion") String descripcion,
            @RequestParam(value = "archivos", required = false) List<MultipartFile> archivos,
            HttpServletRequest request
    ) {
        return ok("Entrega enviada", trabajoService.entregar(idTrabajo, id(request), descripcion, archivos));
    }

    @PutMapping("/entregas/{idEntrega}/aprobar")
    public ResponseEntity<ApiResponse<TrabajoDTO.Detalle>> aprobar(@PathVariable Long idEntrega, HttpServletRequest request) {
        return ok("Entrega aprobada", trabajoService.aprobarEntrega(idEntrega, id(request)));
    }

    @PutMapping("/entregas/{idEntrega}/cambios")
    public ResponseEntity<ApiResponse<TrabajoDTO.Detalle>> cambios(
            @PathVariable Long idEntrega,
            @RequestBody TrabajoDTO.CambiosRequest body,
            HttpServletRequest request
    ) {
        return ok("Cambios solicitados", trabajoService.pedirCambios(idEntrega, id(request), body.comentario()));
    }

    @PostMapping(value = "/{idTrabajo}/archivos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<TrabajoDTO.Archivo>> subirArchivo(
            @PathVariable Long idTrabajo,
            @RequestParam("archivo") MultipartFile archivo,
            HttpServletRequest request
    ) {
        return ok("Archivo subido", trabajoService.subirArchivo(idTrabajo, id(request), archivo));
    }

    @GetMapping("/archivos/{idArchivo}")
    public ResponseEntity<InputStreamResource> descargar(@PathVariable Long idArchivo, HttpServletRequest request) {
        TrabajoService.ArchivoDescarga a = trabajoService.archivoTrabajo(idArchivo, id(request));
        return DescargaArchivo.responder(s3StorageService, a.key(), a.nombre(), a.contentType());
    }

    private Long id(HttpServletRequest request) {
        return jwtUtil.getIdFromRequest(request);
    }

    private <T> ResponseEntity<ApiResponse<T>> ok(String mensaje, T data) {
        return ResponseEntity.ok(new ApiResponse<>(mensaje, data));
    }
}
