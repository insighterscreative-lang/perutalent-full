package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.ContratoDTO;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.BadRequestException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ConflictException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ForbiddenException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ResourceNotFoundException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Contrato;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Postulacion;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Trabajo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.UsuarioEmpleado;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.UsuarioEmpleador;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.ContratoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.PagoTrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.PostulacionRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.TrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.ComisionPacta;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.FechaPeru;

import lombok.RequiredArgsConstructor;

/**
 * Contrato de compromiso entre el negocio y el freelancer, y de ambos con Pacta.
 * El negocio propone y firma; el freelancer acepta y firma; luego el negocio paga y empieza el trabajo.
 */
@Service
@RequiredArgsConstructor
public class ContratoService {

    public static final String PROPUESTO = "PROPUESTO";
    public static final String ACEPTADO = "ACEPTADO";
    public static final String RECHAZADO = "RECHAZADO";
    public static final String CANCELADO = "CANCELADO";
    public static final String VERSION_TERMINOS = "2026-12";

    private static final Set<String> MODALIDADES = Set.of("REMOTO", "PRESENCIAL", "HIBRIDO");
    private static final BigDecimal MONTO_MINIMO = new BigDecimal("20");
    private static final BigDecimal MONTO_MAXIMO = new BigDecimal("100000");
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy", new Locale("es", "PE"));
    private static final DateTimeFormatter FECHA_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm", new Locale("es", "PE"));

    private final ContratoRepository contratoRepository;
    private final PostulacionRepository postulacionRepository;
    private final TrabajoRepository trabajoRepository;
    private final PagoTrabajoRepository pagoTrabajoRepository;
    private final TrabajoService trabajoService;
    private final FiltroContactoService filtro;
    private final ControlContactoService controlContacto;
    private final CulqiService culqiService;

    @Value("${culqi.enabled:false}")
    private boolean culqiHabilitado;

    @Value("${app.pagos-simulados:false}")
    private boolean pagosSimulados;

    public ContratoDTO.Comision calcular(BigDecimal monto) {
        BigDecimal m = monto == null ? BigDecimal.ZERO : monto.setScale(2, RoundingMode.HALF_UP);
        BigDecimal comision = ComisionPacta.comision(m);
        return new ContratoDTO.Comision(m, ComisionPacta.porcentaje(m), comision, m.subtract(comision));
    }

    @Transactional
    public ContratoDTO.Detalle proponer(Long idPostulacion, Long idUsuario, ContratoDTO.Propuesta req, String ip) {
        Postulacion postulacion = postulacionRepository.findById(idPostulacion)
                .orElseThrow(() -> new ResourceNotFoundException("Postulación no encontrada"));
        UsuarioEmpleador empleador = postulacion.getIdOferta().getIdEmpleador();
        if (!empleador.getUsuario().getId().equals(idUsuario)) {
            throw new ForbiddenException("Solo el negocio que publicó la oferta puede proponer el contrato");
        }
        controlContacto.verificarActivo(empleador.getUsuario());
        if (!TrabajoService.POSTULACION_ACEPTADA.equals(postulacion.getEstadoPostulacion())) {
            throw new ConflictException("Primero preselecciona a esta persona para poder contratarla");
        }
        if (trabajoRepository.findFirstByOfertaId(postulacion.getIdOferta().getId()).isPresent()) {
            throw new ConflictException("Esta oferta ya tiene a una persona contratada");
        }
        contratoRepository.findFirstByPostulacionIdOrderByIdDesc(idPostulacion).ifPresent(c -> {
            if (PROPUESTO.equals(c.getEstado())) {
                throw new ConflictException("Ya enviaste una propuesta. Cancélala si quieres cambiarla");
            }
        });
        if (!Boolean.TRUE.equals(req.aceptaTerminos())) {
            throw new BadRequestException("Debes aceptar los términos del contrato y de Pacta");
        }

        BigDecimal monto = validarMonto(req.monto());
        LocalDate inicio = fecha(req.fechaInicio(), "la fecha de inicio");
        LocalDate fin = fecha(req.fechaFin(), "la fecha de entrega");
        LocalDate hoy = FechaPeru.ahora().toLocalDate();
        if (inicio.isBefore(hoy)) {
            throw new BadRequestException("La fecha de inicio no puede ser anterior a hoy");
        }
        if (fin.isBefore(inicio)) {
            throw new BadRequestException("La fecha de entrega debe ser igual o posterior al inicio");
        }
        if (fin.isAfter(inicio.plusYears(1))) {
            throw new BadRequestException("El contrato puede durar hasta un año");
        }
        String entregables = texto(req.entregables(), 10, 3000, "Los entregables");
        if (filtro.revisar(entregables, List.of(), true).isPresent()) {
            throw new BadRequestException("Los entregables no pueden incluir teléfonos, enlaces, correos, redes, medios de pago externos ni direcciones");
        }
        String modalidad = req.modalidad() == null ? "" : req.modalidad().trim().toUpperCase(Locale.ROOT);
        if (!MODALIDADES.contains(modalidad)) {
            throw new BadRequestException("Elige la modalidad: remoto, presencial o híbrido");
        }
        String direccion = null;
        String referencia = null;
        if (!"REMOTO".equals(modalidad)) {
            direccion = texto(req.direccion(), 5, 300, "La dirección");
            referencia = req.referencia() == null || req.referencia().isBlank() ? null : texto(req.referencia(), 1, 300, "La referencia");
            if (filtro.revisar(direccion + " " + (referencia == null ? "" : referencia), List.of(), false).isPresent()) {
                throw new BadRequestException("La dirección no puede incluir teléfonos, enlaces ni correos");
            }
        }

        ContratoDTO.Comision c = calcular(monto);
        Contrato contrato = new Contrato();
        contrato.setPostulacion(postulacion);
        contrato.setEmpleador(empleador);
        contrato.setEmpleado(postulacion.getIdEmpleado());
        contrato.setCodigo("PENDIENTE");
        contrato.setEstado(PROPUESTO);
        contrato.setMonto(c.monto());
        contrato.setComisionPct(c.porcentaje());
        contrato.setComision(c.comision());
        contrato.setMontoFreelancer(c.montoFreelancer());
        contrato.setFechaInicio(inicio);
        contrato.setFechaFin(fin);
        contrato.setEntregables(entregables);
        contrato.setModalidad(modalidad);
        contrato.setDireccion(direccion);
        contrato.setReferencia(referencia);
        contrato.setVersionTerminos(VERSION_TERMINOS);
        contrato.setFechaPropuesta(FechaPeru.ahora());
        contrato.setIpEmpresa(recortar(ip, 60));
        contrato = contratoRepository.save(contrato);
        contrato.setCodigo("PCT-" + hoy.getYear() + "-" + String.format("%05d", contrato.getId()));
        contrato = contratoRepository.save(contrato);
        return detalle(contrato, idUsuario);
    }

    @Transactional(readOnly = true)
    public ContratoDTO.Detalle actual(Long idPostulacion, Long idUsuario) {
        Postulacion postulacion = postulacionRepository.findById(idPostulacion)
                .orElseThrow(() -> new ResourceNotFoundException("Postulación no encontrada"));
        validarParticipante(postulacion, idUsuario);
        return contratoRepository.findFirstByPostulacionIdOrderByIdDesc(idPostulacion)
                .map(c -> detalle(c, idUsuario))
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public ContratoDTO.Detalle ver(Long idContrato, Long idUsuario) {
        Contrato c = contrato(idContrato);
        validarParticipante(c.getPostulacion(), idUsuario);
        return detalle(c, idUsuario);
    }

    @Transactional
    public ContratoDTO.Detalle aceptar(Long idContrato, Long idUsuario, ContratoDTO.Firma firma, String ip) {
        Contrato c = contrato(idContrato);
        if (!c.getEmpleado().getUsuario().getId().equals(idUsuario)) {
            throw new ForbiddenException("Solo la persona contratada puede aceptar este contrato");
        }
        controlContacto.verificarActivo(c.getEmpleado().getUsuario());
        if (!PROPUESTO.equals(c.getEstado())) {
            throw new ConflictException("Este contrato ya no está pendiente");
        }
        if (firma == null || !Boolean.TRUE.equals(firma.aceptaTerminos())) {
            throw new BadRequestException("Debes aceptar los términos del contrato y de Pacta");
        }
        c.setEstado(ACEPTADO);
        c.setFechaFirmaFreelancer(FechaPeru.ahora());
        c.setIpFreelancer(recortar(ip, 60));
        contratoRepository.save(c);
        trabajoService.crearTrabajoDesdeContrato(c);
        return detalle(c, idUsuario);
    }

    @Transactional
    public ContratoDTO.Detalle rechazar(Long idContrato, Long idUsuario, ContratoDTO.Firma firma) {
        Contrato c = contrato(idContrato);
        if (!c.getEmpleado().getUsuario().getId().equals(idUsuario)) {
            throw new ForbiddenException("Solo la persona contratada puede responder este contrato");
        }
        if (!PROPUESTO.equals(c.getEstado())) {
            throw new ConflictException("Este contrato ya no está pendiente");
        }
        String motivo = firma == null || firma.motivo() == null || firma.motivo().isBlank() ? null : firma.motivo().trim();
        if (motivo != null) {
            controlContacto.controlar(c.getEmpleado().getUsuario(), c.getPostulacion().getId(), "contrato", motivo, List.of(), true);
        }
        c.setEstado(RECHAZADO);
        c.setMotivoRechazo(motivo == null ? null : recortar(motivo, 500));
        c.setFechaCierre(FechaPeru.ahora());
        contratoRepository.save(c);
        return detalle(c, idUsuario);
    }

    @Transactional
    public ContratoDTO.Detalle cancelar(Long idContrato, Long idUsuario) {
        Contrato c = contrato(idContrato);
        if (!c.getEmpleador().getUsuario().getId().equals(idUsuario)) {
            throw new ForbiddenException("Solo el negocio puede cancelar su propuesta");
        }
        if (!PROPUESTO.equals(c.getEstado())) {
            throw new ConflictException("Solo puedes cancelar una propuesta que aún no fue aceptada");
        }
        c.setEstado(CANCELADO);
        c.setFechaCierre(FechaPeru.ahora());
        contratoRepository.save(c);
        return detalle(c, idUsuario);
    }

    @Transactional
    public ContratoDTO.Detalle pagar(Long idContrato, Long idUsuario, ContratoDTO.PagoRequest req) {
        Contrato c = contrato(idContrato);
        if (!c.getEmpleador().getUsuario().getId().equals(idUsuario)) {
            throw new ForbiddenException("Solo el negocio puede pagar este contrato");
        }
        if (!ACEPTADO.equals(c.getEstado())) {
            throw new ConflictException("El freelancer aún no aceptó el contrato");
        }
        Trabajo trabajo = trabajoRepository.findByPostulacionId(c.getPostulacion().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Trabajo no encontrado"));
        if (!TrabajoService.PENDIENTE_PAGO.equals(trabajo.getEstado())) {
            throw new ConflictException("Este contrato ya fue pagado");
        }

        String chargeId;
        if (culqiHabilitado) {
            if (req == null || req.tokenId() == null || req.tokenId().isBlank()) {
                throw new BadRequestException("No se recibió la tarjeta");
            }
            Map<String, Object> metadata = new LinkedHashMap<>();
            metadata.put("origen", "pacta");
            metadata.put("id_contrato", String.valueOf(c.getId()));
            metadata.put("codigo", c.getCodigo());
            Map<String, Object> cargo = culqiService.crearCargo(
                    req.tokenId().trim(),
                    c.getMonto().movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValueExact(),
                    c.getEmpleador().getUsuario().getEmail(),
                    "Pacta " + c.getCodigo(),
                    metadata);
            chargeId = culqiService.obtenerId(cargo);
        } else if (pagosSimulados) {
            chargeId = "simulado-" + c.getCodigo();
        } else {
            throw new ConflictException("Los pagos con tarjeta aún no están disponibles");
        }

        trabajoService.registrarPagoRecibido(trabajo, chargeId);
        return detalle(c, idUsuario);
    }

    // ----------------------------------------------------------------

    private Contrato contrato(Long id) {
        return contratoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contrato no encontrado"));
    }

    private void validarParticipante(Postulacion p, Long idUsuario) {
        boolean empleado = p.getIdEmpleado().getUsuario().getId().equals(idUsuario);
        boolean empleador = p.getIdOferta().getIdEmpleador().getUsuario().getId().equals(idUsuario);
        if (!empleado && !empleador) {
            throw new ForbiddenException("No tienes acceso a este contrato");
        }
    }

    private ContratoDTO.Detalle detalle(Contrato c, Long idUsuario) {
        boolean soyEmpresa = c.getEmpleador().getUsuario().getId().equals(idUsuario);
        boolean verDireccion = soyEmpresa || ACEPTADO.equals(c.getEstado());
        String estadoPago = null;
        if (ACEPTADO.equals(c.getEstado())) {
            estadoPago = trabajoRepository.findByPostulacionId(c.getPostulacion().getId())
                    .flatMap(t -> pagoTrabajoRepository.findByTrabajoId(t.getId()))
                    .map(p -> p.getEstado())
                    .orElse(null);
        }
        UsuarioEmpleador e = c.getEmpleador();
        UsuarioEmpleado f = c.getEmpleado();
        return new ContratoDTO.Detalle(
                c.getId(),
                c.getCodigo(),
                c.getEstado(),
                soyEmpresa ? "EMPLEADOR" : "EMPLEADO",
                c.getPostulacion().getId(),
                c.getPostulacion().getIdOferta().getTitulo(),
                e.getNombreComercial(),
                e.getRazonSocial(),
                e.getTipoDoc() + " " + e.getNumDoc(),
                nombre(f),
                f.getTipoDoc() == null ? null : f.getTipoDoc() + " " + f.getNumDoc(),
                c.getMonto(),
                c.getComisionPct(),
                c.getComision(),
                c.getMontoFreelancer(),
                c.getFechaInicio().format(FECHA),
                c.getFechaFin().format(FECHA),
                c.getEntregables(),
                c.getModalidad(),
                verDireccion ? c.getDireccion() : null,
                verDireccion ? c.getReferencia() : null,
                fechaHora(c.getFechaPropuesta()),
                fechaHora(c.getFechaFirmaFreelancer()),
                c.getMotivoRechazo(),
                c.getVersionTerminos(),
                clausulas(c),
                estadoPago,
                !culqiHabilitado && pagosSimulados
        );
    }

    /** Texto del contrato. Cambiarlo implica subir VERSION_TERMINOS. */
    public static List<String> clausulas(Contrato c) {
        List<String> l = new ArrayList<>();
        String monto = "S/ " + c.getMonto().setScale(2, RoundingMode.HALF_UP).toPlainString();
        String neto = "S/ " + c.getMontoFreelancer().setScale(2, RoundingMode.HALF_UP).toPlainString();
        String comision = "S/ " + c.getComision().setScale(2, RoundingMode.HALF_UP).toPlainString();
        String pct = c.getComisionPct().stripTrailingZeros().toPlainString() + "%";
        String modalidad = switch (c.getModalidad()) {
            case "PRESENCIAL" -> "presencial";
            case "HIBRIDO" -> "híbrida (presencial y remota)";
            default -> "remota";
        };
        l.add("Objeto. El freelancer se compromete a realizar para el negocio los entregables descritos en este contrato, con la calidad y dentro del alcance acordados.");
        l.add("Precio. El precio total es " + monto + ". El negocio lo paga a través de Pacta antes de empezar. Pacta guarda el pago y lo transfiere al freelancer cuando el negocio aprueba la entrega final, descontando la comisión de Pacta de " + pct + " (" + comision + "). El freelancer recibe " + neto + ".");
        l.add("Plazo. El trabajo se realiza del " + c.getFechaInicio().format(FECHA) + " al " + c.getFechaFin().format(FECHA) + ". Cualquier cambio de plazo se acuerda por escrito dentro de Pacta.");
        l.add("Modalidad. El trabajo es de modalidad " + modalidad + "."
                + ("REMOTO".equals(c.getModalidad()) ? "" : " La dirección del lugar de trabajo solo se comparte dentro de este contrato y se muestra al freelancer cuando lo acepta."));
        l.add("Entregas y cambios. El freelancer envía sus entregas dentro de Pacta. El negocio puede aprobarlas o pedir cambios razonables dentro del alcance acordado. Los trabajos adicionales requieren un nuevo contrato.");
        l.add("Trato dentro de Pacta. Ambas partes se comprometen a comunicarse, contratar y pagar únicamente a través de Pacta durante este trabajo y durante los 12 meses siguientes para cualquier trabajo entre ellas que nazca de este contacto. Queda prohibido compartir teléfonos, correos, redes sociales, enlaces o medios de pago externos. El incumplimiento permite a Pacta suspender las cuentas involucradas.");
        l.add("Conducta. Ambas partes se tratan con respeto, cumplen los plazos y guardan confidencialidad sobre la información del otro que conozcan por este trabajo.");
        l.add("Desacuerdos y cancelación. Si hay un desacuerdo, cualquiera de las partes puede pedir la mediación de Pacta desde el Libro de Reclamaciones. Si el trabajo se cancela antes de la entrega final, Pacta decidirá la devolución total o parcial según el avance demostrado.");
        l.add("Aceptación electrónica. Este contrato se acepta con un clic en Pacta. Pacta registra la fecha, la hora y la dirección IP de cada firma como constancia. Versión de términos " + c.getVersionTerminos() + ".");
        return l;
    }

    private BigDecimal validarMonto(BigDecimal monto) {
        if (monto == null) {
            throw new BadRequestException("Indica el monto del contrato");
        }
        if (monto.compareTo(MONTO_MINIMO) < 0) {
            throw new BadRequestException("El monto mínimo es S/ " + MONTO_MINIMO);
        }
        if (monto.compareTo(MONTO_MAXIMO) > 0) {
            throw new BadRequestException("El monto máximo es S/ " + MONTO_MAXIMO);
        }
        return monto.setScale(2, RoundingMode.HALF_UP);
    }

    private LocalDate fecha(String valor, String nombre) {
        try {
            return LocalDate.parse(valor);
        } catch (Exception e) {
            throw new BadRequestException("Indica " + nombre);
        }
    }

    private String texto(String valor, int min, int max, String nombre) {
        String t = valor == null ? "" : valor.trim();
        if (t.length() < min) {
            throw new BadRequestException(nombre + " debe tener al menos " + min + " caracteres");
        }
        if (t.length() > max) {
            throw new BadRequestException(nombre + " puede tener hasta " + max + " caracteres");
        }
        return t;
    }

    private static String nombre(UsuarioEmpleado e) {
        return ((e.getNombre() == null ? "" : e.getNombre()) + " " + (e.getApellido() == null ? "" : e.getApellido())).trim();
    }

    private static String fechaHora(LocalDateTime f) {
        return f == null ? null : f.format(FECHA_HORA);
    }

    private static String recortar(String v, int max) {
        if (v == null) return null;
        return v.length() > max ? v.substring(0, max) : v;
    }
}
