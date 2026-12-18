package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.BadRequestException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ConflictException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ForbiddenException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ResourceNotFoundException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.DatosCobro;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.PagoTrabajo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Usuario;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.DatosCobroRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.InfraccionContactoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.PagoTrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.TrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.UsuarioEstadoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.UsuarioRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.FechaPeru;

import lombok.RequiredArgsConstructor;

/** Datos de cobro del freelancer y panel de administrador de Pacta (pagos por transferir y cuentas suspendidas). */
@Service
@RequiredArgsConstructor
public class CobroAdminService {

    private static final Set<String> METODOS = Set.of("BANCO", "YAPE", "PLIN");
    private static final DateTimeFormatter FH = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm", new Locale("es", "PE"));

    private final DatosCobroRepository datosCobroRepository;
    private final UsuarioRepository usuarioRepository;
    private final PagoTrabajoRepository pagoTrabajoRepository;
    private final TrabajoRepository trabajoRepository;
    private final InfraccionContactoRepository infraccionRepository;
    private final UsuarioEstadoRepository usuarioEstadoRepository;

    @Value("${app.admin-emails:insighters.creative@gmail.com}")
    private String adminEmails;

    // ---------------- Datos de cobro ----------------

    @Transactional(readOnly = true)
    public Map<String, Object> misDatos(Long idUsuario) {
        return datosCobroRepository.findByUsuarioId(idUsuario).map(this::datos).orElse(null);
    }

    @Transactional
    public Map<String, Object> guardar(Long idUsuario, Map<String, String> body) {
        Usuario u = usuarioRepository.findById(idUsuario).orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        String metodo = val(body, "metodo").toUpperCase(Locale.ROOT);
        if (!METODOS.contains(metodo)) throw new BadRequestException("Elige cómo quieres cobrar");
        String numero = val(body, "numero").replaceAll("[\\s-]", "");
        String titular = val(body, "titular");
        if (titular.length() < 5 || titular.length() > 150) throw new BadRequestException("Escribe el nombre completo del titular");
        String banco = null;
        String cci = null;
        if ("BANCO".equals(metodo)) {
            banco = val(body, "banco");
            if (banco.isBlank()) throw new BadRequestException("Elige el banco");
            if (!numero.matches("\\d{8,20}")) throw new BadRequestException("El número de cuenta debe tener solo números");
            cci = val(body, "cci").replaceAll("[\\s-]", "");
            if (!cci.isBlank() && !cci.matches("\\d{20}")) throw new BadRequestException("El CCI debe tener 20 números");
            if (cci.isBlank()) cci = null;
        } else if (!numero.matches("9\\d{8}")) {
            throw new BadRequestException("Escribe el celular asociado de 9 dígitos");
        }
        String doc = val(body, "documentoTitular");
        DatosCobro d = datosCobroRepository.findByUsuarioId(idUsuario).orElseGet(DatosCobro::new);
        d.setUsuario(u);
        d.setMetodo(metodo);
        d.setBanco(banco);
        d.setNumero(numero);
        d.setCci(cci);
        d.setTitular(titular);
        d.setDocumentoTitular(doc.isBlank() ? null : doc);
        d.setFechaActualizacion(FechaPeru.ahora());
        return datos(datosCobroRepository.save(d));
    }

    // ---------------- Administrador ----------------

    public boolean esAdmin(Long idUsuario) {
        Set<String> admins = Arrays.stream(adminEmails.split(","))
                .map(s -> s.trim().toLowerCase(Locale.ROOT)).filter(s -> !s.isBlank()).collect(Collectors.toSet());
        return usuarioRepository.findById(idUsuario).map(u -> admins.contains(u.getEmail().toLowerCase(Locale.ROOT))).orElse(false);
    }

    private void exigirAdmin(Long idUsuario) {
        if (!esAdmin(idUsuario)) throw new ForbiddenException("No tienes acceso");
    }

    @Transactional(readOnly = true)
    public Map<String, Object> panel(Long idUsuario) {
        exigirAdmin(idUsuario);
        List<Map<String, Object>> pagos = pagoTrabajoRepository.findAllByOrderByIdDesc().stream().map(this::pago).toList();
        List<Map<String, Object>> suspendidos = usuarioRepository.findAll().stream()
                .filter(u -> u.getEstado() != null && !"Activo".equals(u.getEstado().getNombreEstado()))
                .map(u -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", u.getId());
                    m.put("email", u.getEmail());
                    m.put("intentos", infraccionRepository.findByUsuarioIdOrderByFechaAsc(u.getId()).stream().map(i -> {
                        Map<String, Object> x = new LinkedHashMap<>();
                        x.put("fecha", i.getFecha().format(FH));
                        x.put("lugar", i.getLugar());
                        x.put("motivo", i.getMotivo());
                        x.put("texto", i.getTexto());
                        return x;
                    }).toList());
                    return m;
                }).toList();
        BigDecimal porTransferir = pagoTrabajoRepository.findAllByOrderByIdDesc().stream()
                .filter(p -> TrabajoService.PAGO_POR_LIBERAR.equals(p.getEstado()))
                .map(p -> p.getMontoFreelancer() == null ? p.getMonto() : p.getMontoFreelancer())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal comisiones = pagoTrabajoRepository.findAllByOrderByIdDesc().stream()
                .filter(p -> !TrabajoService.PAGO_PENDIENTE.equals(p.getEstado()) && p.getComision() != null)
                .map(PagoTrabajo::getComision)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("porTransferir", porTransferir);
        r.put("comisiones", comisiones);
        r.put("pagos", pagos);
        r.put("suspendidos", suspendidos);
        return r;
    }

    @Transactional
    public Map<String, Object> marcarTransferido(Long idUsuario, Long idPago, String referencia) {
        exigirAdmin(idUsuario);
        PagoTrabajo p = pagoTrabajoRepository.findById(idPago).orElseThrow(() -> new ResourceNotFoundException("Pago no encontrado"));
        if (!TrabajoService.PAGO_POR_LIBERAR.equals(p.getEstado())) {
            throw new ConflictException("Este pago no está listo para transferir");
        }
        String ref = referencia == null ? "" : referencia.trim();
        if (ref.length() < 3) throw new BadRequestException("Escribe el número de operación de la transferencia");
        p.setEstado(TrabajoService.PAGO_LIBERADO);
        p.setFechaLiberacion(FechaPeru.ahora());
        p.setReferenciaTransferencia(ref.length() > 200 ? ref.substring(0, 200) : ref);
        pagoTrabajoRepository.save(p);
        return pago(p);
    }

    @Transactional
    public void reactivar(Long idUsuario, Long idCuenta) {
        exigirAdmin(idUsuario);
        Usuario u = usuarioRepository.findById(idCuenta).orElseThrow(() -> new ResourceNotFoundException("Cuenta no encontrada"));
        usuarioEstadoRepository.findByNombreEstado("Activo").ifPresent(u::setEstado);
        usuarioRepository.save(u);
        infraccionRepository.deleteAll(infraccionRepository.findByUsuarioIdOrderByFechaAsc(idCuenta));
    }

    private Map<String, Object> pago(PagoTrabajo p) {
        var t = p.getTrabajo();
        Usuario freelancer = t.getEmpleado().getUsuario();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("trabajo", t.getOferta().getTitulo());
        m.put("negocio", t.getEmpleador().getNombreComercial());
        m.put("freelancer", (t.getEmpleado().getNombre() + " " + t.getEmpleado().getApellido()).trim());
        m.put("freelancerEmail", freelancer.getEmail());
        m.put("monto", p.getMonto());
        m.put("comision", p.getComision());
        m.put("montoFreelancer", p.getMontoFreelancer() == null ? p.getMonto() : p.getMontoFreelancer());
        m.put("estado", p.getEstado());
        m.put("fechaPago", p.getFechaPago() == null ? null : p.getFechaPago().format(FH));
        m.put("fechaAprobacion", p.getFechaAprobacion() == null ? null : p.getFechaAprobacion().format(FH));
        m.put("fechaTransferencia", p.getFechaLiberacion() == null ? null : p.getFechaLiberacion().format(FH));
        m.put("referencia", p.getReferenciaTransferencia());
        m.put("cargo", p.getCulqiChargeId());
        m.put("datosCobro", datosCobroRepository.findByUsuarioId(freelancer.getId()).map(this::datos).orElse(null));
        return m;
    }

    private Map<String, Object> datos(DatosCobro d) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("metodo", d.getMetodo());
        m.put("banco", d.getBanco());
        m.put("numero", d.getNumero());
        m.put("cci", d.getCci());
        m.put("titular", d.getTitular());
        m.put("documentoTitular", d.getDocumentoTitular());
        return m;
    }

    private static String val(Map<String, String> body, String k) {
        String v = body == null ? null : body.get(k);
        return v == null ? "" : v.trim();
    }
}
