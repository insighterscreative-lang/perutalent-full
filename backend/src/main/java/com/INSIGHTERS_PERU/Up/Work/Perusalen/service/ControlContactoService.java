package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.BadRequestException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ForbiddenException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.InfraccionContacto;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Usuario;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.InfraccionContactoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.UsuarioEstadoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.UsuarioRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.FechaPeru;

import lombok.RequiredArgsConstructor;

/**
 * Aplica el filtro de datos de contacto. Cada intento queda registrado; al llegar al límite
 * la cuenta se suspende y se avisa al equipo.
 */
@Service
@RequiredArgsConstructor
public class ControlContactoService {

    public static final int LIMITE = 2;

    private final FiltroContactoService filtro;
    private final InfraccionContactoRepository infraccionRepository;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioEstadoRepository usuarioEstadoRepository;
    private final EmailService emailService;
    private final PlatformTransactionManager transactionManager;

    @Value("${app.support-email:insighters.creative@gmail.com}")
    private String correoEquipo;

    public void verificarActivo(Usuario usuario) {
        if (usuario.getEstado() != null && !"Activo".equals(usuario.getEstado().getNombreEstado())) {
            throw new ForbiddenException("Tu cuenta está suspendida. Escríbenos desde el Libro de Reclamaciones si crees que es un error.");
        }
    }

    /** Lanza un error si el texto tiene datos de contacto. Registra la infracción antes. */
    /**
     * Revisa un mensaje del chat. Si solo trae un dato suelto (teléfono, correo, enlace, usuario), lo devuelve con ese
     * dato oculto y cuenta como oportunidad; si hay intención de salir de Pacta, no se envía.
     */
    public String filtrarChat(Usuario usuario, Long idPostulacion, String texto, List<String> recientes, List<String> historial) {
        verificarActivo(usuario);
        List<String> previos = recientes == null ? List.of() : recientes;
        List<String> todo = historial == null ? List.of() : historial;
        FiltroContactoService.Analisis a = filtro.analizar(texto, previos, true, todo);
        switch (a.accion()) {
            case "enviar":
                return texto;
            case "ocultar":
                contarInfraccion(usuario, idPostulacion, "chat", a.motivo(), texto);
                return a.texto();
            case "frenar":
                throw new BadRequestException("No se envió: parece " + a.motivo() + ". "
                        + "En Pacta todo se coordina dentro de la plataforma.");
            default:
                controlar(usuario, idPostulacion, "chat", texto, previos, true);
                return texto;
        }
    }

    /** Registra la oportunidad usada; si es la segunda, suspende la cuenta, avisa al equipo y corta el envío. */
    private void contarInfraccion(Usuario usuario, Long idPostulacion, String lugar, String motivo, String texto) {
        TransactionTemplate nueva = new TransactionTemplate(transactionManager);
        nueva.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        long total = nueva.execute(st -> {
            registrar(usuario, idPostulacion, lugar, motivo, texto);
            long n = infraccionRepository.countByUsuarioId(usuario.getId());
            if (n >= LIMITE) {
                suspender(usuario);
            }
            return n;
        });
        if (total >= LIMITE) {
            avisarEquipo(usuario);
            throw new ForbiddenException("Volviste a intentar compartir datos de contacto. Tu cuenta quedó en revisión y el equipo de Pacta revisará el caso.");
        }
    }

    public void controlar(Usuario usuario, Long idPostulacion, String lugar, String texto, List<String> recientes, boolean conDireccion) {
        verificarActivo(usuario);
        Optional<String> motivo = filtro.revisar(texto, recientes == null ? List.of() : recientes, conDireccion);
        if (motivo.isEmpty()) {
            return;
        }
        if (FiltroContactoService.esLeve(motivo.get())) {
            throw new BadRequestException("No se envió: parece " + motivo.get() + ". "
                    + "En Pacta todo se coordina dentro de la plataforma.");
        }
        contarInfraccion(usuario, idPostulacion, lugar, motivo.get(), texto);
        throw new BadRequestException(
                "No se envió: parece que incluye " + motivo.get() + ". En Pacta todo se coordina y se paga dentro de la plataforma"
                + (FiltroContactoService.MOTIVO_DIRECCION.equals(motivo.get()) ? "; si el trabajo es presencial, la dirección va en el contrato" : "")
                + ". Si vuelve a pasar, tu cuenta pasará a revisión del equipo de Pacta.");
    }

    private void registrar(Usuario usuario, Long idPostulacion, String lugar, String motivo, String texto) {
        InfraccionContacto i = new InfraccionContacto();
        i.setUsuario(usuario);
        i.setIdPostulacion(idPostulacion);
        i.setLugar(lugar);
        i.setMotivo(motivo);
        i.setTexto(texto == null ? null : texto.length() > 600 ? texto.substring(0, 600) : texto);
        i.setFecha(FechaPeru.ahora());
        infraccionRepository.save(i);
    }

    private void suspender(Usuario usuario) {
        usuarioEstadoRepository.findByNombreEstado("Inactivo").ifPresent(estado -> {
            Usuario u = usuarioRepository.findById(usuario.getId()).orElse(usuario);
            u.setEstado(estado);
            usuarioRepository.save(u);
        });
    }

    private void avisarEquipo(Usuario usuario) {
        try {
            emailService.enviarSuspensionAlEquipo(correoEquipo, usuario.getEmail(),
                    infraccionRepository.findByUsuarioIdOrderByFechaAsc(usuario.getId()));
        } catch (Exception e) {
            System.out.println("No se pudo avisar la suspensión: " + e.getMessage());
        }
    }
}
