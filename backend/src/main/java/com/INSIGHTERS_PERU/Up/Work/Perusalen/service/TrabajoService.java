package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.NegocioActivo;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.TrabajoDTO;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.BadRequestException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ConflictException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ResourceNotFoundException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ForbiddenException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.ActividadTrabajo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.ArchivoTrabajo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.EntregaTrabajo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.MensajeChat;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.OfertaLaboral;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.PagoTrabajo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Postulacion;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.TareaTrabajo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Trabajo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Usuario;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.UsuarioEmpleado;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.UsuarioEmpleador;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.ActividadTrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.ArchivoTrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.CalificacionRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.EntregaTrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.MensajeChatRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.OfertaLaboralRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.PagoTrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.PostulacionRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.TareaTrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.TrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.UsuarioEmpleadoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.UsuarioEmpleadorRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.FechaPeru;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TrabajoService {

    public static final String POSTULACION_ACEPTADA = "ACEPTADA";
    public static final String POSTULACION_CONTRATADA = "CONTRATADA";

    public static final String PENDIENTE_PAGO = "PENDIENTE_PAGO";
    public static final String EN_CURSO = "EN_CURSO";
    public static final String EN_REVISION = "EN_REVISION";
    public static final String CAMBIOS_SOLICITADOS = "CAMBIOS_SOLICITADOS";
    public static final String FINALIZADO = "FINALIZADO";

    public static final String PAGO_PENDIENTE = "PENDIENTE_PAGO";
    public static final String PAGO_RETENIDO = "RETENIDO";
    public static final String PAGO_POR_LIBERAR = "POR_LIBERAR";
    public static final String PAGO_LIBERADO = "LIBERADO";

    private static final String ENTREGA_ENVIADA = "ENVIADA";
    private static final String ENTREGA_APROBADA = "APROBADA";

    private static final List<String> ESTADOS_CON_CHAT = List.of(POSTULACION_ACEPTADA, POSTULACION_CONTRATADA);
    private static final DateTimeFormatter FORMATO_FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy", new Locale("es", "PE"));
    private static final DateTimeFormatter FORMATO_FECHA_HORA = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    private final TrabajoRepository trabajoRepository;
    private final PostulacionRepository postulacionRepository;
    private final OfertaLaboralRepository ofertaLaboralRepository;
    private final MensajeChatRepository mensajeChatRepository;
    private final TareaTrabajoRepository tareaTrabajoRepository;
    private final EntregaTrabajoRepository entregaTrabajoRepository;
    private final ArchivoTrabajoRepository archivoTrabajoRepository;
    private final PagoTrabajoRepository pagoTrabajoRepository;
    private final ActividadTrabajoRepository actividadTrabajoRepository;
    private final ControlContactoService controlContacto;
    private final ChatEnVivoService chatEnVivo;
    private final AvisoPagosService avisoPagos;
    private final com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.ContratoRepository contratoRepository;
    private final CalificacionRepository calificacionRepository;
    private final UsuarioEmpleadoRepository usuarioEmpleadoRepository;
    private final UsuarioEmpleadorRepository usuarioEmpleadorRepository;
    private final S3StorageService s3StorageService;

    @Transactional(readOnly = true)
    public List<TrabajoDTO.ItemBandeja> bandeja(Long idUsuario) {
        List<Postulacion> postulaciones = postulacionesConChat(idUsuario);

        return postulaciones.stream()
                .map(p -> itemBandeja(p, idUsuario))
                .sorted(Comparator.comparing(
                        (TrabajoDTO.ItemBandeja i) -> i.fechaUltimo() == null ? "" : i.fechaUltimo()
                ).reversed())
                .toList();
    }

    @Transactional(readOnly = true)
    public long conversacionesConNoLeidos(Long idUsuario) {
        return postulacionesConChat(idUsuario).stream()
                .filter(p -> mensajeChatRepository.countByPostulacionIdAndAutorIdNotAndLeidoFalse(p.getId(), idUsuario) > 0)
                .count();
    }

    @Transactional(readOnly = true)
    public TrabajoDTO.Detalle detalle(Long idPostulacion, Long idUsuario) {
        Postulacion postulacion = postulacionParticipante(idPostulacion, idUsuario);
        boolean soyEmpleado = esEmpleado(postulacion, idUsuario);
        Trabajo trabajo = trabajoRepository.findByPostulacionId(idPostulacion).orElse(null);

        List<TrabajoDTO.Tarea> tareas = trabajo == null
                ? tareasDesdeTexto(postulacion.getIdOferta().getTareasEspecificas())
                : tareaTrabajoRepository.findByTrabajoIdOrderByOrdenAscIdAsc(trabajo.getId()).stream()
                        .map(t -> new TrabajoDTO.Tarea(t.getId(), t.getTexto(), Boolean.TRUE.equals(t.getHecha())))
                        .toList();

        List<TrabajoDTO.Entrega> entregas = new ArrayList<>();
        List<TrabajoDTO.Archivo> archivos = new ArrayList<>();
        List<TrabajoDTO.Actividad> actividad = new ArrayList<>();
        TrabajoDTO.Pago pago = null;
        boolean yaCalifico = false;

        if (trabajo != null) {
            entregas = entregaTrabajoRepository.findByTrabajoIdOrderByFechaDescIdDesc(trabajo.getId()).stream()
                    .map(e -> toEntrega(e, idUsuario))
                    .toList();
            archivos = archivoTrabajoRepository.findByTrabajoIdOrderByFechaDescIdDesc(trabajo.getId()).stream()
                    .map(a -> toArchivo(a, idUsuario))
                    .toList();
            actividad = actividadTrabajoRepository.findByTrabajoIdOrderByFechaDescIdDesc(trabajo.getId()).stream()
                    .map(a -> new TrabajoDTO.Actividad(
                            a.getDescripcion(),
                            a.getAutor() == null ? "Pacta" : nombreUsuario(a.getAutor()),
                            fechaHora(a.getFecha())))
                    .toList();
            pago = pagoTrabajoRepository.findByTrabajoId(trabajo.getId())
                    .map(p -> toPago(p, soyEmpleado))
                    .orElse(null);
            yaCalifico = calificacionRepository.existsByIdPostulacionIdAndIdCalificadorId(idPostulacion, idUsuario);
        }

        String estado = trabajo == null ? "PRESELECCIONADO" : trabajo.getEstado();

        return new TrabajoDTO.Detalle(
                postulacion.getId(),
                trabajo == null ? null : trabajo.getId(),
                soyEmpleado ? "EMPLEADO" : "EMPLEADOR",
                estado,
                ofertaResumen(postulacion.getIdOferta()),
                soyEmpleado ? personaEmpresa(postulacion.getIdOferta().getIdEmpleador()) : personaEmpleado(postulacion.getIdEmpleado()),
                personaEmpleado(postulacion.getIdEmpleado()),
                trabajo == null ? null : fechaHora(trabajo.getFechaInicio()),
                trabajo == null ? null : fechaHora(trabajo.getFechaFin()),
                tareas,
                entregas,
                archivos,
                pago,
                actividad,
                trabajo != null && FINALIZADO.equals(trabajo.getEstado()) && !yaCalifico,
                yaCalifico,
                contratoRepository.findFirstByPostulacionIdOrderByIdDesc(idPostulacion).map(c -> c.getEstado()).orElse(null)
        );
    }

    @Transactional
    public List<TrabajoDTO.Mensaje> mensajes(Long idPostulacion, Long idUsuario) {
        Postulacion postulacion = postulacionParticipante(idPostulacion, idUsuario);
        if (mensajeChatRepository.marcarLeidos(idPostulacion, idUsuario) > 0) {
            chatEnVivo.avisarAlConfirmar(otroParticipante(postulacion, idUsuario), "leido", java.util.Map.of("idPostulacion", idPostulacion));
        }

        return mensajeChatRepository.findByPostulacionIdOrderByFechaAscIdAsc(idPostulacion).stream()
                .map(m -> toMensaje(m, idUsuario))
                .toList();
    }

    @Transactional
    public TrabajoDTO.Mensaje enviarMensaje(Long idPostulacion, Long idUsuario, String texto, MultipartFile archivo) {
        Postulacion postulacion = postulacionParticipante(idPostulacion, idUsuario);
        String limpio = texto == null ? "" : texto.trim();
        boolean conArchivo = archivo != null && !archivo.isEmpty();

        if (limpio.isEmpty() && !conArchivo) {
            throw new BadRequestException("Escribe un mensaje o adjunta un archivo.");
        }

        if (limpio.length() > 2000) {
            throw new BadRequestException("El mensaje puede tener hasta 2000 caracteres.");
        }

        Usuario autor = usuarioDe(postulacion, idUsuario);
        LocalDateTime desde = FechaPeru.ahora().minusMinutes(60);
        List<String> recientes = new java.util.ArrayList<>(mensajeChatRepository
                .findTop15ByPostulacionIdAndAutorIdAndFechaAfterAndTextoIsNotNullOrderByFechaDescIdDesc(idPostulacion, idUsuario, desde)
                .stream().map(MensajeChat::getTexto).toList());
        java.util.Collections.reverse(recientes);
        String textoFinal = limpio.isEmpty() ? limpio : controlContacto.filtrarChat(autor, idPostulacion, limpio, recientes,
                limpio.length() <= 60 ? mensajeChatRepository.textosDelAutor(idPostulacion, idUsuario) : List.of());
        if (conArchivo) {
            controlContacto.controlar(autor, idPostulacion, "nombre de archivo", nombreArchivo(archivo), List.of(), false);
        }

        MensajeChat mensaje = new MensajeChat();
        mensaje.setPostulacion(postulacion);
        mensaje.setAutor(autor);
        mensaje.setTexto(textoFinal.isEmpty() ? null : textoFinal);
        mensaje.setFecha(FechaPeru.ahora());
        mensaje.setLeido(false);

        if (conArchivo) {
            mensaje.setArchivoKey(s3StorageService.subirArchivoGeneral(archivo, idUsuario, "chat"));
            mensaje.setArchivoNombre(nombreArchivo(archivo));
            mensaje.setArchivoTamano(archivo.getSize());
        }

        MensajeChat guardado = mensajeChatRepository.save(mensaje);
        java.util.Map<String, Object> aviso = java.util.Map.of("idPostulacion", idPostulacion, "idMensaje", guardado.getId());
        chatEnVivo.avisarAlConfirmar(otroParticipante(postulacion, idUsuario), "mensaje", aviso);
        chatEnVivo.avisarAlConfirmar(idUsuario, "mensaje", aviso);
        return toMensaje(guardado, idUsuario);
    }

    @Transactional(readOnly = true)
    public void escribiendo(Long idPostulacion, Long idUsuario) {
        Postulacion postulacion = postulacionParticipante(idPostulacion, idUsuario);
        chatEnVivo.avisar(otroParticipante(postulacion, idUsuario), "escribiendo", java.util.Map.of("idPostulacion", idPostulacion));
    }

    private Long otroParticipante(Postulacion p, Long idUsuario) {
        return esEmpleado(p, idUsuario)
                ? p.getIdOferta().getIdEmpleador().getUsuario().getId()
                : p.getIdEmpleado().getUsuario().getId();
    }

    @Transactional(readOnly = true)
    public ArchivoDescarga archivoMensaje(Long idMensaje, Long idUsuario) {
        MensajeChat mensaje = mensajeChatRepository.findById(idMensaje)
                .orElseThrow(() -> new ResourceNotFoundException("Archivo no encontrado"));
        postulacionParticipante(mensaje.getPostulacion().getId(), idUsuario);

        if (mensaje.getArchivoKey() == null) {
            throw new ResourceNotFoundException("Archivo no encontrado");
        }

        return new ArchivoDescarga(mensaje.getArchivoKey(), mensaje.getArchivoNombre(), null);
    }

    @Transactional
    public TrabajoDTO.Detalle contratar(Long idPostulacion, Long idUsuario) {
        throw new ConflictException("Para contratar, envía una propuesta de contrato desde el trabajo.");
    }

    /** Crea el trabajo cuando el freelancer acepta el contrato. Queda esperando el pago del negocio. */
    @Transactional
    public Trabajo crearTrabajoDesdeContrato(com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Contrato contrato) {
        Postulacion postulacion = contrato.getPostulacion();
        OfertaLaboral oferta = postulacion.getIdOferta();

        if (!POSTULACION_ACEPTADA.equals(postulacion.getEstadoPostulacion())) {
            throw new ConflictException("Solo puedes contratar a postulantes preseleccionados");
        }

        if (trabajoRepository.findFirstByOfertaId(oferta.getId()).isPresent()) {
            throw new ConflictException("Esta oferta ya tiene a una persona contratada");
        }

        LocalDateTime ahora = FechaPeru.ahora();

        Trabajo trabajo = new Trabajo();
        trabajo.setPostulacion(postulacion);
        trabajo.setOferta(oferta);
        trabajo.setEmpleado(postulacion.getIdEmpleado());
        trabajo.setEmpleador(contrato.getEmpleador());
        trabajo.setEstado(PENDIENTE_PAGO);
        trabajo.setMonto(contrato.getMonto());
        trabajo.setFechaInicio(ahora);
        trabajo = trabajoRepository.save(trabajo);

        int orden = 0;
        for (TrabajoDTO.Tarea t : tareasDesdeTexto(contrato.getEntregables())) {
            TareaTrabajo tarea = new TareaTrabajo();
            tarea.setTrabajo(trabajo);
            tarea.setTexto(t.texto());
            tarea.setHecha(false);
            tarea.setOrden(orden++);
            tareaTrabajoRepository.save(tarea);
        }

        PagoTrabajo pago = new PagoTrabajo();
        pago.setTrabajo(trabajo);
        pago.setMonto(contrato.getMonto());
        pago.setComisionPct(contrato.getComisionPct());
        pago.setComision(contrato.getComision());
        pago.setMontoFreelancer(contrato.getMontoFreelancer());
        pago.setEstado(PAGO_PENDIENTE);
        pago.setFechaRegistro(ahora);
        pagoTrabajoRepository.save(pago);

        postulacion.setEstadoPostulacion(POSTULACION_CONTRATADA);
        postulacionRepository.save(postulacion);

        oferta.setEmpleadoSeleccionado(postulacion.getIdEmpleado());
        oferta.setEstadoOferta("FINALIZADA");
        ofertaLaboralRepository.save(oferta);

        registrar(trabajo, postulacion.getIdEmpleado().getUsuario(), "Firmó el contrato " + contrato.getCodigo());
        registrar(trabajo, null, "Esperando el pago del negocio para empezar");
        return trabajo;
    }

    /** Marca el pago como recibido y empieza el trabajo. */
    @Transactional
    public void registrarPagoRecibido(Trabajo trabajo, String chargeId) {
        PagoTrabajo pago = pagoTrabajoRepository.findByTrabajoId(trabajo.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Pago no encontrado"));
        if (!PAGO_PENDIENTE.equals(pago.getEstado())) {
            throw new ConflictException("Este trabajo ya fue pagado");
        }
        LocalDateTime ahora = FechaPeru.ahora();
        pago.setEstado(PAGO_RETENIDO);
        pago.setCulqiChargeId(chargeId);
        pago.setFechaPago(ahora);
        pagoTrabajoRepository.save(pago);
        trabajo.setEstado(EN_CURSO);
        trabajo.setFechaInicio(ahora);
        trabajoRepository.save(trabajo);
        registrar(trabajo, trabajo.getEmpleador().getUsuario(), "Pagó S/ " + pago.getMonto().toPlainString() + ". Pacta guarda el pago hasta que se apruebe la entrega");
    }

    @Transactional
    public TrabajoDTO.Tarea actualizarTarea(Long idTarea, Long idUsuario, TrabajoDTO.TareaRequest request) {
        TareaTrabajo tarea = tareaTrabajoRepository.findById(idTarea)
                .orElseThrow(() -> new ResourceNotFoundException("Tarea no encontrada"));
        Trabajo trabajo = tarea.getTrabajo();
        postulacionParticipante(trabajo.getPostulacion().getId(), idUsuario);
        validarAbierto(trabajo);

        if (request.hecha() != null && !request.hecha().equals(tarea.getHecha())) {
            tarea.setHecha(request.hecha());
            registrar(trabajo, usuarioDe(trabajo.getPostulacion(), idUsuario),
                    (request.hecha() ? "Completó la tarea: " : "Reabrió la tarea: ") + tarea.getTexto());
        }

        if (request.texto() != null && !request.texto().isBlank()) {
            controlContacto.controlar(usuarioDe(trabajo.getPostulacion(), idUsuario), trabajo.getPostulacion().getId(),
                    "tarea", request.texto(), List.of(), true);
            tarea.setTexto(recortar(request.texto().trim(), 300));
        }

        tarea = tareaTrabajoRepository.save(tarea);
        return new TrabajoDTO.Tarea(tarea.getId(), tarea.getTexto(), Boolean.TRUE.equals(tarea.getHecha()));
    }

    @Transactional
    public TrabajoDTO.Tarea agregarTarea(Long idTrabajo, Long idUsuario, TrabajoDTO.TareaRequest request) {
        Trabajo trabajo = trabajoParticipante(idTrabajo, idUsuario);
        validarAbierto(trabajo);

        if (request.texto() == null || request.texto().isBlank()) {
            throw new BadRequestException("Escribe la tarea.");
        }
        controlContacto.controlar(usuarioDe(trabajo.getPostulacion(), idUsuario), trabajo.getPostulacion().getId(),
                "tarea", request.texto(), List.of(), true);

        TareaTrabajo tarea = new TareaTrabajo();
        tarea.setTrabajo(trabajo);
        tarea.setTexto(recortar(request.texto().trim(), 300));
        tarea.setHecha(false);
        tarea.setOrden(tareaTrabajoRepository.findByTrabajoIdOrderByOrdenAscIdAsc(idTrabajo).size());
        tarea = tareaTrabajoRepository.save(tarea);

        registrar(trabajo, usuarioDe(trabajo.getPostulacion(), idUsuario), "Agregó la tarea: " + tarea.getTexto());
        return new TrabajoDTO.Tarea(tarea.getId(), tarea.getTexto(), false);
    }

    @Transactional
    public TrabajoDTO.Detalle entregar(Long idTrabajo, Long idUsuario, String descripcion, List<MultipartFile> archivos) {
        Trabajo trabajo = trabajoParticipante(idTrabajo, idUsuario);

        if (!trabajo.getEmpleado().getUsuario().getId().equals(idUsuario)) {
            throw new ForbiddenException("Solo la persona contratada puede enviar entregas");
        }

        if (!EN_CURSO.equals(trabajo.getEstado()) && !CAMBIOS_SOLICITADOS.equals(trabajo.getEstado())) {
            throw new ConflictException("Ya hay una entrega en revisión");
        }

        if (descripcion == null || descripcion.isBlank()) {
            throw new BadRequestException("Describe lo que estás entregando.");
        }
        controlContacto.controlar(usuarioDe(trabajo.getPostulacion(), idUsuario), trabajo.getPostulacion().getId(),
                "entrega", descripcion, List.of(), true);

        EntregaTrabajo entrega = new EntregaTrabajo();
        entrega.setTrabajo(trabajo);
        entrega.setDescripcion(recortar(descripcion.trim(), 2000));
        entrega.setEstado(ENTREGA_ENVIADA);
        entrega.setFecha(FechaPeru.ahora());
        entrega = entregaTrabajoRepository.save(entrega);

        Usuario autor = trabajo.getEmpleado().getUsuario();
        if (archivos != null) {
            for (MultipartFile archivo : archivos) {
                if (archivo != null && !archivo.isEmpty()) {
                    guardarArchivo(trabajo, entrega, autor, archivo);
                }
            }
        }

        trabajo.setEstado(EN_REVISION);
        trabajoRepository.save(trabajo);
        registrar(trabajo, autor, "Envió una entrega para revisión");

        return detalle(trabajo.getPostulacion().getId(), idUsuario);
    }

    @Transactional
    public TrabajoDTO.Detalle aprobarEntrega(Long idEntrega, Long idUsuario) {
        EntregaTrabajo entrega = entregaParaRevisar(idEntrega, idUsuario);
        Trabajo trabajo = entrega.getTrabajo();
        LocalDateTime ahora = FechaPeru.ahora();

        entrega.setEstado(ENTREGA_APROBADA);
        entrega.setFechaRevision(ahora);
        entregaTrabajoRepository.save(entrega);

        trabajo.setEstado(FINALIZADO);
        trabajo.setFechaFin(ahora);
        trabajoRepository.save(trabajo);

        PagoTrabajo pagoAprobado = pagoTrabajoRepository.findByTrabajoId(trabajo.getId()).orElse(null);
        if (pagoAprobado != null && PAGO_RETENIDO.equals(pagoAprobado.getEstado())) {
            pagoAprobado.setEstado(PAGO_POR_LIBERAR);
            pagoAprobado.setFechaAprobacion(ahora);
            pagoTrabajoRepository.save(pagoAprobado);
        }

        Usuario autor = trabajo.getEmpleador().getUsuario();
        registrar(trabajo, autor, "Aprobó la entrega");
        if (pagoAprobado != null) {
            BigDecimal neto = pagoAprobado.getMontoFreelancer() == null ? pagoAprobado.getMonto() : pagoAprobado.getMontoFreelancer();
            registrar(trabajo, null, "Pacta transferirá S/ " + neto.toPlainString() + " al freelancer");
            avisoPagos.pagoPorLiberar(pagoAprobado);
        }

        return detalle(trabajo.getPostulacion().getId(), idUsuario);
    }

    @Transactional
    public TrabajoDTO.Detalle pedirCambios(Long idEntrega, Long idUsuario, String comentario) {
        if (comentario == null || comentario.isBlank()) {
            throw new BadRequestException("Indica qué cambios necesitas.");
        }

        EntregaTrabajo entrega = entregaParaRevisar(idEntrega, idUsuario);
        Trabajo trabajo = entrega.getTrabajo();
        controlContacto.controlar(usuarioDe(trabajo.getPostulacion(), idUsuario), trabajo.getPostulacion().getId(),
                "pedido de cambios", comentario, List.of(), true);

        entrega.setEstado(CAMBIOS_SOLICITADOS);
        entrega.setComentario(recortar(comentario.trim(), 2000));
        entrega.setFechaRevision(FechaPeru.ahora());
        entregaTrabajoRepository.save(entrega);

        trabajo.setEstado(CAMBIOS_SOLICITADOS);
        trabajoRepository.save(trabajo);
        registrar(trabajo, trabajo.getEmpleador().getUsuario(), "Pidió cambios en la entrega");

        return detalle(trabajo.getPostulacion().getId(), idUsuario);
    }

    @Transactional
    public TrabajoDTO.Archivo subirArchivo(Long idTrabajo, Long idUsuario, MultipartFile archivo) {
        Trabajo trabajo = trabajoParticipante(idTrabajo, idUsuario);
        Usuario autor = usuarioDe(trabajo.getPostulacion(), idUsuario);
        ArchivoTrabajo guardado = guardarArchivo(trabajo, null, autor, archivo);
        registrar(trabajo, autor, "Subió el archivo " + guardado.getNombre());
        return toArchivo(guardado, idUsuario);
    }

    @Transactional(readOnly = true)
    public ArchivoDescarga archivoTrabajo(Long idArchivo, Long idUsuario) {
        ArchivoTrabajo archivo = archivoTrabajoRepository.findById(idArchivo)
                .orElseThrow(() -> new ResourceNotFoundException("Archivo no encontrado"));
        trabajoParticipante(archivo.getTrabajo().getId(), idUsuario);
        return new ArchivoDescarga(archivo.getArchivoKey(), archivo.getNombre(), archivo.getContentType());
    }

    @Transactional(readOnly = true)
    public TrabajoDTO.ResumenPagos pagos(Long idUsuario) {
        UsuarioEmpleado empleado = NegocioActivo.activo() ? null : usuarioEmpleadoRepository.findByUsuarioId(idUsuario).orElse(null);
        List<Trabajo> trabajos;
        boolean soyEmpleado = empleado != null;

        if (soyEmpleado) {
            trabajos = trabajoRepository.findByEmpleadoIdOrderByFechaInicioDesc(empleado.getId());
        } else {
            UsuarioEmpleador empleador = usuarioEmpleadorRepository.findByUsuarioId(idUsuario)
                    .orElseThrow(() -> new ResourceNotFoundException("Perfil no encontrado"));
            trabajos = trabajoRepository.findByEmpleadorIdOrderByFechaInicioDesc(empleador.getId());
        }

        List<TrabajoDTO.Pago> pagos = trabajos.stream()
                .map(t -> pagoTrabajoRepository.findByTrabajoId(t.getId()).orElse(null))
                .filter(Objects::nonNull)
                .map(p -> toPago(p, soyEmpleado))
                .toList();

        BigDecimal pendiente = sumar(pagos, PAGO_RETENIDO).add(sumar(pagos, PAGO_POR_LIBERAR));
        BigDecimal liberado = sumar(pagos, PAGO_LIBERADO);

        return new TrabajoDTO.ResumenPagos(pendiente, liberado, pendiente.add(liberado), pagos);
    }

    @Transactional(readOnly = true)
    public List<Trabajo> trabajosDeEmpleado(Long idEmpleado) {
        return trabajoRepository.findByEmpleadoIdOrderByFechaInicioDesc(idEmpleado);
    }

    @Transactional(readOnly = true)
    public List<Trabajo> trabajosDeEmpleador(Long idEmpleador) {
        return trabajoRepository.findByEmpleadorIdOrderByFechaInicioDesc(idEmpleador);
    }

    @Transactional(readOnly = true)
    public void completarPerfil(com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.TrabajoPerfilDTO dto, Trabajo t, boolean vistaEmpleado) {
        dto.setIdTrabajo(t.getId());
        dto.setIdPostulacion(t.getPostulacion().getId());
        dto.setEstadoTrabajo(t.getEstado());
        dto.setContraparte(vistaEmpleado ? nombreEmpresa(t.getEmpleador()) : nombreEmpleado(t.getEmpleado()));
        dto.setIdContraparte(vistaEmpleado ? t.getEmpleador().getId() : t.getEmpleado().getId());
        dto.setFechaInicio(fecha(t.getFechaInicio() == null ? null : t.getFechaInicio().toLocalDate()));
        dto.setFechaFin(fecha(t.getFechaFin() == null ? null : t.getFechaFin().toLocalDate()));
        dto.setMontoTotal(t.getMonto());
        OfertaLaboral o = t.getOferta();
        dto.setEmpleador(nombreEmpresa(t.getEmpleador()));
        if (o.getIdDistrito() != null) dto.setDistrito(o.getIdDistrito().getNombreDistrito());
        if (o.getIdCategoria() != null) dto.setCategoria(o.getIdCategoria().getNombreCategoria());
        if (o.getIdMod() != null) dto.setModalidad(o.getIdMod().getNombreMod());
        if (o.getIdExperienciaRequerida() != null) dto.setExperiencia(o.getIdExperienciaRequerida().getNombreExp());
        if (o.getIdDuracion() != null && o.getCantidadDuracion() != null) {
            dto.setTipoDuracion(duracionTexto(o));
        }
        if (o.getFechaPublicacion() != null) dto.setFechaPublicacion(o.getFechaPublicacion().toString());
        if (o.getHabilidades() != null) {
            dto.setHabilidades(o.getHabilidades().stream()
                    .filter(h -> h.getIdHabilidad() != null)
                    .map(h -> new com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.TrabajoPerfilDTO.HabilidadTrabajoDTO(
                            h.getIdHabilidad().getId(), h.getIdHabilidad().getNombreHabilidad()))
                    .toList());
        }
        Long idCalificado = vistaEmpleado ? t.getEmpleado().getUsuario().getId() : t.getEmpleador().getUsuario().getId();
        calificacionRepository.findByIdPostulacionId(t.getPostulacion().getId()).stream()
                .filter(c -> c.getIdCalificado().getId().equals(idCalificado))
                .findFirst()
                .ifPresent(c -> {
                    dto.setPuntuacion(c.getPuntuacion());
                    dto.setComentario(c.getComentario());
                });
    }

    @Transactional(readOnly = true)
    public java.util.Optional<Trabajo> trabajoDeOferta(Long idOferta) {
        return trabajoRepository.findFirstByOfertaId(idOferta);
    }

    public record ArchivoDescarga(String key, String nombre, String contentType) {
    }

    private List<Postulacion> postulacionesConChat(Long idUsuario) {
        UsuarioEmpleado empleado = NegocioActivo.activo() ? null : usuarioEmpleadoRepository.findByUsuarioId(idUsuario).orElse(null);

        if (empleado != null) {
            return postulacionRepository.findByIdEmpleadoIdAndEstadoPostulacionIn(empleado.getId(), ESTADOS_CON_CHAT);
        }

        UsuarioEmpleador empleador = usuarioEmpleadorRepository.findByUsuarioId(idUsuario).orElse(null);

        if (empleador != null) {
            return postulacionRepository.findByIdOfertaIdEmpleadorIdAndEstadoPostulacionIn(empleador.getId(), ESTADOS_CON_CHAT);
        }

        return List.of();
    }

    private TrabajoDTO.ItemBandeja itemBandeja(Postulacion p, Long idUsuario) {
        boolean soyEmpleado = esEmpleado(p, idUsuario);
        Trabajo trabajo = trabajoRepository.findByPostulacionId(p.getId()).orElse(null);
        MensajeChat ultimo = mensajeChatRepository.findFirstByPostulacionIdOrderByFechaDescIdDesc(p.getId()).orElse(null);

        String vistaPrevia = null;
        String fecha = null;

        if (ultimo != null) {
            vistaPrevia = ultimo.getTexto() != null ? ultimo.getTexto() : "Archivo: " + ultimo.getArchivoNombre();
            fecha = fechaHora(ultimo.getFecha());
        } else if (trabajo != null) {
            fecha = fechaHora(trabajo.getFechaInicio());
        } else if (p.getFechaPostulacion() != null) {
            fecha = fechaHora(p.getFechaPostulacion().atStartOfDay());
        }

        return new TrabajoDTO.ItemBandeja(
                p.getId(),
                trabajo == null ? null : trabajo.getId(),
                p.getIdOferta().getTitulo(),
                soyEmpleado ? personaEmpresa(p.getIdOferta().getIdEmpleador()) : personaEmpleado(p.getIdEmpleado()),
                trabajo == null ? "PRESELECCIONADO" : trabajo.getEstado(),
                vistaPrevia,
                fecha,
                mensajeChatRepository.countByPostulacionIdAndAutorIdNotAndLeidoFalse(p.getId(), idUsuario)
        );
    }

    private Postulacion postulacionParticipante(Long idPostulacion, Long idUsuario) {
        Postulacion postulacion = postulacionRepository.findById(idPostulacion)
                .orElseThrow(() -> new ResourceNotFoundException("Trabajo no encontrado"));

        boolean empleado = esEmpleado(postulacion, idUsuario);
        boolean empleador = postulacion.getIdOferta().getIdEmpleador().getUsuario().getId().equals(idUsuario);

        if (!empleado && !empleador) {
            throw new ForbiddenException("No tienes acceso a este trabajo");
        }

        if (!ESTADOS_CON_CHAT.contains(postulacion.getEstadoPostulacion())) {
            throw new ConflictException("El chat se habilita cuando la postulación es preseleccionada");
        }

        return postulacion;
    }

    private Trabajo trabajoParticipante(Long idTrabajo, Long idUsuario) {
        Trabajo trabajo = trabajoRepository.findById(idTrabajo)
                .orElseThrow(() -> new ResourceNotFoundException("Trabajo no encontrado"));
        postulacionParticipante(trabajo.getPostulacion().getId(), idUsuario);
        return trabajo;
    }

    private EntregaTrabajo entregaParaRevisar(Long idEntrega, Long idUsuario) {
        EntregaTrabajo entrega = entregaTrabajoRepository.findById(idEntrega)
                .orElseThrow(() -> new ResourceNotFoundException("Entrega no encontrada"));
        Trabajo trabajo = entrega.getTrabajo();

        if (!trabajo.getEmpleador().getUsuario().getId().equals(idUsuario)) {
            throw new ForbiddenException("Solo la empresa puede revisar las entregas");
        }

        if (!ENTREGA_ENVIADA.equals(entrega.getEstado()) || !EN_REVISION.equals(trabajo.getEstado())) {
            throw new ConflictException("Esta entrega ya fue revisada");
        }

        return entrega;
    }

    private void validarAbierto(Trabajo trabajo) {
        if (FINALIZADO.equals(trabajo.getEstado())) {
            throw new ConflictException("El trabajo ya está finalizado");
        }
        if (PENDIENTE_PAGO.equals(trabajo.getEstado())) {
            throw new ConflictException("El trabajo empieza cuando el negocio realice el pago");
        }
    }

    private boolean esEmpleado(Postulacion p, Long idUsuario) {
        return p.getIdEmpleado().getUsuario().getId().equals(idUsuario);
    }

    private Usuario usuarioDe(Postulacion p, Long idUsuario) {
        return esEmpleado(p, idUsuario)
                ? p.getIdEmpleado().getUsuario()
                : p.getIdOferta().getIdEmpleador().getUsuario();
    }

    private ArchivoTrabajo guardarArchivo(Trabajo trabajo, EntregaTrabajo entrega, Usuario autor, MultipartFile archivo) {
        ArchivoTrabajo nuevo = new ArchivoTrabajo();
        nuevo.setTrabajo(trabajo);
        nuevo.setEntrega(entrega);
        nuevo.setAutor(autor);
        nuevo.setNombre(nombreArchivo(archivo));
        nuevo.setArchivoKey(s3StorageService.subirArchivoGeneral(archivo, autor.getId(), "trabajos"));
        nuevo.setContentType(archivo.getContentType());
        nuevo.setTamano(archivo.getSize());
        nuevo.setFecha(FechaPeru.ahora());
        return archivoTrabajoRepository.save(nuevo);
    }

    private void registrar(Trabajo trabajo, Usuario autor, String descripcion) {
        ActividadTrabajo actividad = new ActividadTrabajo();
        actividad.setTrabajo(trabajo);
        actividad.setAutor(autor);
        actividad.setDescripcion(recortar(descripcion, 300));
        actividad.setFecha(FechaPeru.ahora());
        actividadTrabajoRepository.save(actividad);
    }

    private TrabajoDTO.Entrega toEntrega(EntregaTrabajo e, Long idUsuario) {
        return new TrabajoDTO.Entrega(
                e.getId(),
                e.getDescripcion(),
                e.getEstado(),
                e.getComentario(),
                fechaHora(e.getFecha()),
                fechaHora(e.getFechaRevision()),
                archivoTrabajoRepository.findByEntregaIdOrderByIdAsc(e.getId()).stream()
                        .map(a -> toArchivo(a, idUsuario))
                        .toList()
        );
    }

    private TrabajoDTO.Archivo toArchivo(ArchivoTrabajo a, Long idUsuario) {
        return new TrabajoDTO.Archivo(
                a.getId(),
                a.getNombre(),
                a.getContentType(),
                a.getTamano(),
                fechaHora(a.getFecha()),
                nombreUsuario(a.getAutor()),
                a.getAutor().getId().equals(idUsuario)
        );
    }

    private TrabajoDTO.Pago toPago(PagoTrabajo p, boolean soyEmpleado) {
        Trabajo t = p.getTrabajo();
        return new TrabajoDTO.Pago(
                p.getId(),
                t.getId(),
                t.getPostulacion().getId(),
                t.getOferta().getTitulo(),
                soyEmpleado ? nombreEmpresa(t.getEmpleador()) : nombreEmpleado(t.getEmpleado()),
                soyEmpleado && p.getMontoFreelancer() != null ? p.getMontoFreelancer() : p.getMonto(),
                p.getEstado(),
                fechaHora(p.getFechaRegistro()),
                fechaHora(p.getFechaLiberacion()),
                p.getMonto(),
                p.getComision(),
                p.getComisionPct()
        );
    }

    private TrabajoDTO.Mensaje toMensaje(MensajeChat m, Long idUsuario) {
        return new TrabajoDTO.Mensaje(
                m.getId(),
                m.getTexto(),
                m.getAutor().getId().equals(idUsuario),
                nombreUsuario(m.getAutor()),
                fechaHora(m.getFecha()),
                m.getArchivoKey() == null ? null : m.getId(),
                m.getArchivoNombre(),
                m.getArchivoTamano()
        );
    }

    public TrabajoDTO.OfertaResumen ofertaResumen(OfertaLaboral o) {
        List<String> habilidades = o.getHabilidades() == null ? List.of() : o.getHabilidades().stream()
                .filter(h -> h.getIdHabilidad() != null)
                .map(h -> h.getIdHabilidad().getNombreHabilidad())
                .toList();

        String duracion = duracionTexto(o);

        return new TrabajoDTO.OfertaResumen(
                o.getId(),
                o.getTitulo(),
                o.getDescripcion(),
                o.getTareasEspecificas(),
                o.getIdCategoria() == null ? null : o.getIdCategoria().getNombreCategoria(),
                o.getIdMod() == null ? null : o.getIdMod().getNombreMod(),
                o.getIdDistrito() == null ? null : o.getIdDistrito().getNombreDistrito(),
                o.getMontoTotal(),
                duracion,
                o.getIdExperienciaRequerida() == null ? null : o.getIdExperienciaRequerida().getNombreExp(),
                fecha(o.getFechaPublicacion()),
                fecha(o.getFechaTerminoPostulacion()),
                o.getEstadoOferta(),
                habilidades,
                personaEmpresa(o.getIdEmpleador())
        );
    }

    public TrabajoDTO.Persona personaEmpleado(UsuarioEmpleado e) {
        String nombre = nombreEmpleado(e);
        return new TrabajoDTO.Persona("EMPLEADO", e.getId(), nombre, iniciales(nombre),
                e.getFotoPerfil() != null && !e.getFotoPerfil().isBlank());
    }

    public TrabajoDTO.Persona personaEmpresa(UsuarioEmpleador e) {
        String nombre = nombreEmpresa(e);
        return new TrabajoDTO.Persona("EMPLEADOR", e.getId(), nombre, iniciales(nombre),
                e.getLogoEmpleador() != null && !e.getLogoEmpleador().isBlank());
    }

    public static String nombreEmpleado(UsuarioEmpleado e) {
        String n = ((e.getNombre() == null ? "" : e.getNombre()) + " " + (e.getApellido() == null ? "" : e.getApellido())).trim();
        return n.isEmpty() ? "Trabajador" : n;
    }

    public static String nombreEmpresa(UsuarioEmpleador e) {
        if (e.getNombreComercial() != null && !e.getNombreComercial().isBlank()) {
            return e.getNombreComercial();
        }
        return e.getRazonSocial() != null && !e.getRazonSocial().isBlank() ? e.getRazonSocial() : "Empresa";
    }

    private String nombreUsuario(Usuario u) {
        return usuarioEmpleadoRepository.findByUsuarioId(u.getId())
                .map(TrabajoService::nombreEmpleado)
                .orElseGet(() -> usuarioEmpleadorRepository.findByUsuarioId(u.getId())
                        .map(TrabajoService::nombreEmpresa)
                        .orElse("Usuario"));
    }

    public static String iniciales(String nombre) {
        if (nombre == null || nombre.isBlank()) {
            return "PT";
        }
        String[] partes = nombre.trim().split("\\s+");
        String r = partes[0].substring(0, 1) + (partes.length > 1 ? partes[1].substring(0, 1) : "");
        return r.toUpperCase();
    }

    private List<TrabajoDTO.Tarea> tareasDesdeTexto(String texto) {
        if (texto == null || texto.isBlank()) {
            return List.of();
        }

        List<TrabajoDTO.Tarea> tareas = new ArrayList<>();
        for (String linea : texto.split("\\r?\\n|;")) {
            String limpia = linea.replaceFirst("^\\s*([-*•·]|\\d+[.)])\\s*", "").trim();
            if (!limpia.isEmpty()) {
                tareas.add(new TrabajoDTO.Tarea(null, recortar(limpia, 300), false));
            }
        }
        return tareas;
    }

    public static String duracionTexto(OfertaLaboral o) {
        if (o.getCantidadDuracion() == null) {
            return null;
        }
        String unidad = o.getIdDuracion() == null ? "" : o.getIdDuracion().getNombreDuracion().toLowerCase();
        if (o.getCantidadDuracion() == 1) {
            if (unidad.endsWith("es")) {
                unidad = unidad.substring(0, unidad.length() - 2);
            } else if (unidad.endsWith("s")) {
                unidad = unidad.substring(0, unidad.length() - 1);
            }
        }
        return (o.getCantidadDuracion() + " " + unidad).trim();
    }

    private BigDecimal sumar(List<TrabajoDTO.Pago> pagos, String estado) {
        return pagos.stream()
                .filter(p -> estado.equals(p.estado()))
                .map(TrabajoDTO.Pago::monto)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private String nombreArchivo(MultipartFile archivo) {
        String n = archivo.getOriginalFilename();
        return recortar(n == null || n.isBlank() ? "archivo" : n, 255);
    }

    private static String recortar(String texto, int max) {
        return texto.length() > max ? texto.substring(0, max) : texto;
    }

    private static String fecha(LocalDate f) {
        return f == null ? null : f.format(FORMATO_FECHA);
    }

    private static String fechaHora(LocalDateTime f) {
        return f == null ? null : f.format(FORMATO_FECHA_HORA);
    }
}
