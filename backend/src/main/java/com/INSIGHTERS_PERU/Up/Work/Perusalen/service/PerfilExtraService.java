package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.PerfilExtraDTO;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.BadRequestException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ConflictException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ForbiddenException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ResourceNotFoundException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.ArchivoTrabajo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Certificado;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.EntregaTrabajo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.ExperienciaLaboral;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.PiezaArchivo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.PiezaPortafolio;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Usuario;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.UsuarioEmpleado;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.ArchivoTrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.CategoriasTrabajosRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.CertificadoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.EntregaTrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.ExperienciaLaboralRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.PiezaArchivoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.PiezaPortafolioRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.UsuarioEmpleadoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.UsuarioEmpleadorRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.UsuarioRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.FechaPeru;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PerfilExtraService {

    private static final DateTimeFormatter ISO = DateTimeFormatter.ISO_LOCAL_DATE;

    private final ExperienciaLaboralRepository experienciaRepository;
    private final CertificadoRepository certificadoRepository;
    private final PiezaPortafolioRepository piezaRepository;
    private final PiezaArchivoRepository piezaArchivoRepository;
    private final CategoriasTrabajosRepository categoriasRepository;
    private final EntregaTrabajoRepository entregaRepository;
    private final ArchivoTrabajoRepository archivoTrabajoRepository;
    private final UsuarioEmpleadoRepository usuarioEmpleadoRepository;
    private final UsuarioEmpleadorRepository usuarioEmpleadorRepository;
    private final UsuarioRepository usuarioRepository;
    private final S3StorageService s3StorageService;

    @Transactional(readOnly = true)
    public List<PerfilExtraDTO.Experiencia> experienciasDeUsuario(Long idUsuario) {
        return experienciasDeEmpleado(empleado(idUsuario).getId());
    }

    @Transactional(readOnly = true)
    public List<PerfilExtraDTO.Experiencia> experienciasDeEmpleado(Long idEmpleado) {
        return experienciaRepository.findByEmpleadoIdOrderByActualDescFechaInicioDesc(idEmpleado).stream()
                .map(this::toExperiencia)
                .toList();
    }

    @Transactional
    public PerfilExtraDTO.Experiencia guardarExperiencia(Long idUsuario, Long idExperiencia, PerfilExtraDTO.ExperienciaRequest r) {
        UsuarioEmpleado empleado = empleado(idUsuario);
        ExperienciaLaboral e = idExperiencia == null ? new ExperienciaLaboral() : experienciaPropia(idExperiencia, empleado);

        String cargo = requerido(r.cargo(), "Escribe el cargo.", 100);
        String empresa = requerido(r.empresa(), "Escribe la empresa.", 100);
        LocalDate inicio = fecha(r.fechaInicio(), true, "Indica la fecha de inicio.");
        boolean actual = Boolean.TRUE.equals(r.actual());
        LocalDate fin = actual ? null : fecha(r.fechaFin(), true, "Indica la fecha de fin o marca que trabajas ahí actualmente.");

        if (fin != null && fin.isBefore(inicio)) {
            throw new BadRequestException("La fecha de fin no puede ser anterior a la de inicio.");
        }

        e.setEmpleado(empleado);
        e.setCargo(cargo);
        e.setEmpresa(empresa);
        e.setFechaInicio(inicio);
        e.setFechaFin(fin);
        e.setActual(actual);
        e.setDescripcion(opcional(r.descripcion(), 1000));

        return toExperiencia(experienciaRepository.save(e));
    }

    @Transactional
    public void eliminarExperiencia(Long idUsuario, Long idExperiencia) {
        experienciaRepository.delete(experienciaPropia(idExperiencia, empleado(idUsuario)));
    }

    @Transactional(readOnly = true)
    public List<PerfilExtraDTO.CertificadoItem> certificadosDeUsuario(Long idUsuario) {
        return certificadosDeEmpleado(empleado(idUsuario).getId());
    }

    @Transactional(readOnly = true)
    public List<PerfilExtraDTO.CertificadoItem> certificadosDeEmpleado(Long idEmpleado) {
        return certificadoRepository.findByEmpleadoIdOrderByFechaEmisionDescIdDesc(idEmpleado).stream()
                .map(this::toCertificado)
                .toList();
    }

    @Transactional
    public PerfilExtraDTO.CertificadoItem guardarCertificado(
            Long idUsuario,
            Long idCertificado,
            String nombre,
            String institucion,
            String fechaEmision,
            String enlaceVerificacion,
            MultipartFile archivo
    ) {
        UsuarioEmpleado empleado = empleado(idUsuario);
        Certificado c = idCertificado == null ? new Certificado() : certificadoPropio(idCertificado, empleado);

        c.setEmpleado(empleado);
        c.setNombre(requerido(nombre, "Escribe el nombre del certificado.", 150));
        c.setInstitucion(requerido(institucion, "Escribe la institución.", 150));
        c.setFechaEmision(fecha(fechaEmision, false, null));
        c.setEnlaceVerificacion(enlace(enlaceVerificacion, false));

        if (archivo != null && !archivo.isEmpty()) {
            validarImagenOPdf(archivo);
            String anterior = c.getArchivoKey();
            c.setArchivoKey(s3StorageService.subirArchivoGeneral(archivo, idUsuario, "certificados"));
            c.setArchivoNombre(archivo.getOriginalFilename());
            c.setContentType(archivo.getContentType());
            borrarSinError(anterior);
        }

        return toCertificado(certificadoRepository.save(c));
    }

    @Transactional
    public void eliminarCertificado(Long idUsuario, Long idCertificado) {
        Certificado c = certificadoPropio(idCertificado, empleado(idUsuario));
        String key = c.getArchivoKey();
        certificadoRepository.delete(c);
        borrarSinError(key);
    }

    @Transactional(readOnly = true)
    public TrabajoService.ArchivoDescarga archivoCertificado(Long idCertificado) {
        Certificado c = certificadoRepository.findById(idCertificado)
                .orElseThrow(() -> new ResourceNotFoundException("Certificado no encontrado"));
        if (c.getArchivoKey() == null) {
            throw new ResourceNotFoundException("Este certificado no tiene archivo");
        }
        return new TrabajoService.ArchivoDescarga(c.getArchivoKey(), c.getArchivoNombre(), c.getContentType());
    }

    @Transactional(readOnly = true)
    public List<PerfilExtraDTO.Pieza> portafolioDeUsuario(Long idUsuario) {
        List<PiezaPortafolio> piezas = piezaRepository.findByUsuarioIdOrderByFechaDescIdDesc(idUsuario);
        if (piezas.isEmpty()) return List.of();
        java.util.Map<Long, List<PiezaArchivo>> extras = new java.util.HashMap<>();
        for (PiezaArchivo a : piezaArchivoRepository.findByPiezaIdInOrderByOrdenAscIdAsc(piezas.stream().map(PiezaPortafolio::getId).toList())) {
            extras.computeIfAbsent(a.getPieza().getId(), k -> new java.util.ArrayList<>()).add(a);
        }
        return piezas.stream().map(p -> toPieza(p, extras.getOrDefault(p.getId(), List.of()))).toList();
    }

    @Transactional(readOnly = true)
    public List<PerfilExtraDTO.Pieza> portafolioDeEmpleado(Long idEmpleado) {
        UsuarioEmpleado e = usuarioEmpleadoRepository.findById(idEmpleado)
                .orElseThrow(() -> new ResourceNotFoundException("Perfil no encontrado"));
        return portafolioDeUsuario(e.getUsuario().getId());
    }

    @Transactional(readOnly = true)
    public List<PerfilExtraDTO.Pieza> portafolioDeEmpleador(Long idEmpleador) {
        return usuarioEmpleadorRepository.findById(idEmpleador)
                .map(e -> portafolioDeUsuario(e.getUsuario().getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Perfil no encontrado"));
    }

    @Transactional
    public PerfilExtraDTO.Pieza guardarPieza(
            Long idUsuario,
            Long idPieza,
            String titulo,
            String descripcion,
            Long idCategoria,
            String enlace,
            MultipartFile archivo
    ) {
        Usuario usuario = usuarioRepository.findById(idUsuario)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        PiezaPortafolio p = idPieza == null ? new PiezaPortafolio() : piezaPropia(idPieza, idUsuario);

        boolean conArchivo = archivo != null && !archivo.isEmpty();
        String enlaceLimpio = enlace(enlace, false);

        if (!conArchivo && enlaceLimpio == null && p.getArchivoKey() == null && p.getEnlace() == null) {
            throw new BadRequestException("Sube un archivo o pega un enlace.");
        }

        p.setUsuario(usuario);
        p.setTitulo(requerido(titulo, "Escribe un título.", 150));
        p.setDescripcion(opcional(descripcion, 1000));
        p.setCategoria(idCategoria == null ? null : categoriasRepository.findById(idCategoria).orElse(null));

        if (conArchivo) {
            validarImagenOPdf(archivo);
            String anterior = p.getArchivoKey();
            p.setTipo("ARCHIVO");
            p.setArchivoKey(s3StorageService.subirArchivoGeneral(archivo, idUsuario, "portafolio"));
            p.setArchivoNombre(archivo.getOriginalFilename());
            p.setContentType(archivo.getContentType());
            p.setEnlace(null);
            p.setPlataforma(null);
            if (p.getTrabajo() == null) {
                borrarSinError(anterior);
            }
        } else if (enlaceLimpio != null) {
            p.setTipo("ENLACE");
            p.setEnlace(enlaceLimpio);
            p.setPlataforma(plataforma(enlaceLimpio));
            if (p.getTrabajo() == null) {
                borrarSinError(p.getArchivoKey());
            }
            p.setArchivoKey(null);
            p.setArchivoNombre(null);
            p.setContentType(null);
        }

        if (p.getFecha() == null) {
            p.setFecha(FechaPeru.ahora());
        }

        return toPieza(piezaRepository.save(p));
    }

    @Transactional
    public PerfilExtraDTO.Pieza piezaDesdeEntrega(Long idUsuario, Long idEntrega) {
        EntregaTrabajo entrega = entregaRepository.findById(idEntrega)
                .orElseThrow(() -> new ResourceNotFoundException("Entrega no encontrada"));

        if (!entrega.getTrabajo().getEmpleado().getUsuario().getId().equals(idUsuario)) {
            throw new ForbiddenException("Solo puedes agregar tus propias entregas");
        }

        if (!"APROBADA".equals(entrega.getEstado())) {
            throw new ConflictException("Solo puedes agregar entregas aprobadas");
        }

        List<ArchivoTrabajo> archivos = archivoTrabajoRepository.findByEntregaIdOrderByIdAsc(idEntrega);
        ArchivoTrabajo principal = archivos.stream()
                .filter(a -> a.getContentType() != null && (a.getContentType().startsWith("image/") || a.getContentType().equals("application/pdf")))
                .findFirst()
                .orElse(archivos.isEmpty() ? null : archivos.get(0));

        if (principal == null) {
            throw new ConflictException("Esta entrega no tiene archivos para mostrar");
        }

        PiezaPortafolio p = new PiezaPortafolio();
        p.setUsuario(entrega.getTrabajo().getEmpleado().getUsuario());
        p.setTitulo(entrega.getTrabajo().getOferta().getTitulo());
        p.setDescripcion(opcional(entrega.getDescripcion(), 1000));
        p.setCategoria(entrega.getTrabajo().getOferta().getIdCategoria());
        p.setTipo("ARCHIVO");
        p.setArchivoKey(principal.getArchivoKey());
        p.setArchivoNombre(principal.getNombre());
        p.setContentType(principal.getContentType());
        p.setTrabajo(entrega.getTrabajo());
        p.setFecha(FechaPeru.ahora());
        PiezaPortafolio guardada = piezaRepository.save(p);

        int orden = 1;
        for (ArchivoTrabajo a : archivos) {
            if (a == principal || orden >= MAX_MEDIOS || a.getContentType() == null) continue;
            if (!a.getContentType().startsWith("image/") && !a.getContentType().startsWith("video/")) continue;
            PiezaArchivo extra = new PiezaArchivo();
            extra.setPieza(guardada);
            extra.setArchivoKey(a.getArchivoKey());
            extra.setArchivoNombre(a.getNombre());
            extra.setContentType(a.getContentType());
            extra.setOrden(orden++);
            piezaArchivoRepository.save(extra);
        }
        return toPieza(guardada);
    }

    @Transactional
    public void eliminarPieza(Long idUsuario, Long idPieza) {
        PiezaPortafolio p = piezaPropia(idPieza, idUsuario);
        List<PiezaArchivo> extras = piezaArchivoRepository.findByPiezaIdOrderByOrdenAscIdAsc(idPieza);
        piezaArchivoRepository.deleteAll(extras);
        piezaRepository.delete(p);
        if (p.getTrabajo() == null) {
            borrarSinError(p.getArchivoKey());
            extras.forEach(a -> borrarSinError(a.getArchivoKey()));
        }
    }

    public static final int MAX_MEDIOS = 10;

    /** Agrega una imagen o video a la pieza (carrusel). Si la pieza aún no tiene portada, pasa a serlo. */
    @Transactional
    public PerfilExtraDTO.Pieza agregarMedio(Long idUsuario, Long idPieza, MultipartFile archivo) {
        PiezaPortafolio p = piezaPropia(idPieza, idUsuario);
        if (archivo == null || archivo.isEmpty()) throw new BadRequestException("Sube una imagen o un video.");
        if ("ENLACE".equals(p.getTipo())) throw new ConflictException("Las piezas con enlace no llevan archivos.");
        String tipo = archivo.getContentType() == null ? "" : archivo.getContentType();
        if (!tipo.startsWith("image/") && !tipo.startsWith("video/")) throw new BadRequestException("Para el carrusel sube imágenes o videos.");
        long extras = piezaArchivoRepository.countByPiezaId(idPieza);
        if ((p.getArchivoKey() == null ? 0 : 1) + extras >= MAX_MEDIOS) {
            throw new ConflictException("Cada pieza admite hasta " + MAX_MEDIOS + " imágenes o videos.");
        }
        String key = s3StorageService.subirArchivoGeneral(archivo, idUsuario, "portafolio");
        if (p.getArchivoKey() == null) {
            p.setTipo("ARCHIVO");
            p.setArchivoKey(key);
            p.setArchivoNombre(archivo.getOriginalFilename());
            p.setContentType(tipo);
            return toPieza(piezaRepository.save(p));
        }
        PiezaArchivo a = new PiezaArchivo();
        a.setPieza(p);
        a.setArchivoKey(key);
        a.setArchivoNombre(archivo.getOriginalFilename());
        a.setContentType(tipo);
        a.setOrden((int) extras + 1);
        piezaArchivoRepository.save(a);
        return toPieza(p);
    }

    /** Quita un archivo de la pieza (0 = portada: el siguiente pasa a ser la portada). */
    @Transactional
    public PerfilExtraDTO.Pieza quitarMedio(Long idUsuario, Long idPieza, Long idMedio) {
        PiezaPortafolio p = piezaPropia(idPieza, idUsuario);
        List<PiezaArchivo> extras = piezaArchivoRepository.findByPiezaIdOrderByOrdenAscIdAsc(idPieza);
        boolean propio = p.getTrabajo() == null;
        if (idMedio == null || idMedio == 0L) {
            if (extras.isEmpty()) throw new ConflictException("La pieza necesita al menos un archivo.");
            String anterior = p.getArchivoKey();
            PiezaArchivo siguiente = extras.get(0);
            p.setArchivoKey(siguiente.getArchivoKey());
            p.setArchivoNombre(siguiente.getArchivoNombre());
            p.setContentType(siguiente.getContentType());
            piezaArchivoRepository.delete(siguiente);
            piezaRepository.save(p);
            if (propio) borrarSinError(anterior);
        } else {
            PiezaArchivo a = extras.stream().filter(x -> x.getId().equals(idMedio)).findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("Archivo no encontrado"));
            piezaArchivoRepository.delete(a);
            if (propio) borrarSinError(a.getArchivoKey());
        }
        return toPieza(p);
    }

    @Transactional(readOnly = true)
    public TrabajoService.ArchivoDescarga archivoMedio(Long idPieza, Long idMedio) {
        PiezaArchivo a = piezaArchivoRepository.findById(idMedio)
                .filter(x -> x.getPieza().getId().equals(idPieza))
                .orElseThrow(() -> new ResourceNotFoundException("Archivo no encontrado"));
        return new TrabajoService.ArchivoDescarga(a.getArchivoKey(), a.getArchivoNombre(), a.getContentType());
    }

    @Transactional(readOnly = true)
    public TrabajoService.ArchivoDescarga archivoPieza(Long idPieza) {
        PiezaPortafolio p = piezaRepository.findById(idPieza)
                .orElseThrow(() -> new ResourceNotFoundException("Pieza no encontrada"));
        if (p.getArchivoKey() == null) {
            throw new ResourceNotFoundException("Esta pieza no tiene archivo");
        }
        return new TrabajoService.ArchivoDescarga(p.getArchivoKey(), p.getArchivoNombre(), p.getContentType());
    }

    private UsuarioEmpleado empleado(Long idUsuario) {
        return usuarioEmpleadoRepository.findByUsuarioId(idUsuario)
                .orElseThrow(() -> new ResourceNotFoundException("Perfil de empleado no encontrado"));
    }

    private ExperienciaLaboral experienciaPropia(Long id, UsuarioEmpleado empleado) {
        ExperienciaLaboral e = experienciaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Experiencia no encontrada"));
        if (!e.getEmpleado().getId().equals(empleado.getId())) {
            throw new ForbiddenException("No puedes modificar esta experiencia");
        }
        return e;
    }

    private Certificado certificadoPropio(Long id, UsuarioEmpleado empleado) {
        Certificado c = certificadoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Certificado no encontrado"));
        if (!c.getEmpleado().getId().equals(empleado.getId())) {
            throw new ForbiddenException("No puedes modificar este certificado");
        }
        return c;
    }

    private PiezaPortafolio piezaPropia(Long id, Long idUsuario) {
        PiezaPortafolio p = piezaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pieza no encontrada"));
        if (!p.getUsuario().getId().equals(idUsuario)) {
            throw new ForbiddenException("No puedes modificar esta pieza");
        }
        return p;
    }

    private void validarImagenOPdf(MultipartFile archivo) {
        String tipo = archivo.getContentType() == null ? "" : archivo.getContentType();
        if (!tipo.startsWith("image/") && !tipo.equals("application/pdf") && !tipo.startsWith("video/")) {
            throw new BadRequestException("Sube una imagen, un PDF o un video.");
        }
    }

    private String plataforma(String enlace) {
        String e = enlace.toLowerCase();
        if (e.contains("instagram.com")) return "INSTAGRAM";
        if (e.contains("facebook.com") || e.contains("fb.watch")) return "FACEBOOK";
        if (e.contains("drive.google.com") || e.contains("docs.google.com")) return "DRIVE";
        return "OTRO";
    }

    private String enlace(String valor, boolean requerido) {
        if (valor == null || valor.isBlank()) {
            if (requerido) throw new BadRequestException("Pega un enlace.");
            return null;
        }
        String limpio = valor.trim();
        if (!limpio.startsWith("http://") && !limpio.startsWith("https://")) {
            limpio = "https://" + limpio;
        }
        if (limpio.length() > 1000 || limpio.contains(" ")) {
            throw new BadRequestException("El enlace no es válido.");
        }
        return limpio;
    }

    private String requerido(String valor, String mensaje, int max) {
        if (valor == null || valor.isBlank()) {
            throw new BadRequestException(mensaje);
        }
        String limpio = valor.trim();
        return limpio.length() > max ? limpio.substring(0, max) : limpio;
    }

    private String opcional(String valor, int max) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        String limpio = valor.trim();
        return limpio.length() > max ? limpio.substring(0, max) : limpio;
    }

    private LocalDate fecha(String valor, boolean requerida, String mensaje) {
        if (valor == null || valor.isBlank()) {
            if (requerida) throw new BadRequestException(mensaje);
            return null;
        }
        try {
            String v = valor.trim();
            return LocalDate.parse(v.length() == 7 ? v + "-01" : v, ISO);
        } catch (DateTimeParseException e) {
            throw new BadRequestException("La fecha no es válida.");
        }
    }

    private void borrarSinError(String key) {
        if (key == null) return;
        try {
            s3StorageService.eliminarArchivo(key);
        } catch (RuntimeException ignored) {
        }
    }

    private PerfilExtraDTO.Experiencia toExperiencia(ExperienciaLaboral e) {
        return new PerfilExtraDTO.Experiencia(
                e.getId(), e.getCargo(), e.getEmpresa(),
                e.getFechaInicio() == null ? null : e.getFechaInicio().format(ISO),
                e.getFechaFin() == null ? null : e.getFechaFin().format(ISO),
                Boolean.TRUE.equals(e.getActual()), e.getDescripcion());
    }

    private PerfilExtraDTO.CertificadoItem toCertificado(Certificado c) {
        return new PerfilExtraDTO.CertificadoItem(
                c.getId(), c.getNombre(), c.getInstitucion(),
                c.getFechaEmision() == null ? null : c.getFechaEmision().format(ISO),
                c.getEnlaceVerificacion(), c.getArchivoKey() != null, c.getArchivoNombre(), c.getContentType());
    }

    private PerfilExtraDTO.Pieza toPieza(PiezaPortafolio p) {
        return toPieza(p, p.getId() == null ? List.of() : piezaArchivoRepository.findByPiezaIdOrderByOrdenAscIdAsc(p.getId()));
    }

    private PerfilExtraDTO.Pieza toPieza(PiezaPortafolio p, List<PiezaArchivo> extras) {
        List<PerfilExtraDTO.Medio> medios = new java.util.ArrayList<>();
        if (p.getArchivoKey() != null) medios.add(new PerfilExtraDTO.Medio(0L, p.getArchivoNombre(), p.getContentType()));
        for (PiezaArchivo a : extras) medios.add(new PerfilExtraDTO.Medio(a.getId(), a.getArchivoNombre(), a.getContentType()));
        return new PerfilExtraDTO.Pieza(
                p.getId(), p.getTitulo(), p.getDescripcion(),
                p.getCategoria() == null ? null : p.getCategoria().getId(),
                p.getCategoria() == null ? null : p.getCategoria().getNombreCategoria(),
                p.getTipo(), p.getEnlace(), p.getPlataforma(),
                p.getArchivoKey() != null, p.getArchivoNombre(), p.getContentType(),
                p.getTrabajo() == null ? null : p.getTrabajo().getId(),
                p.getFecha() == null ? null : p.getFecha().toLocalDate().format(ISO),
                medios);
    }
}
