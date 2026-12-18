package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.NegocioActivo;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.CalificacionRequestDTO;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.CalificacionRequestDTO.ItemRanking;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.CalificacionRequestDTO.Resena;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.BadRequestException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ConflictException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ForbiddenException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ResourceNotFoundException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Calificacion;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Trabajo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Usuario;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.UsuarioEmpleado;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.UsuarioEmpleador;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.CalificacionRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.EmpleadoCategoriaRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.EmpleadorCategoriaRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.TrabajoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.UsuarioEmpleadoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.UsuarioEmpleadorRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.util.FechaPeru;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CalificacionService {

    private static final DateTimeFormatter FORMATO = DateTimeFormatter.ofPattern("dd/MM/yyyy", new Locale("es", "PE"));

    private final CalificacionRepository calificacionRepository;
    private final TrabajoRepository trabajoRepository;
    private final UsuarioEmpleadoRepository usuarioEmpleadoRepository;
    private final UsuarioEmpleadorRepository usuarioEmpleadorRepository;
    private final EmpleadoCategoriaRepository empleadoCategoriaRepository;
    private final EmpleadorCategoriaRepository empleadorCategoriaRepository;
    private final TrabajoService trabajoService;

    @Transactional
    public Resena calificar(Long idTrabajo, Long idUsuario, CalificacionRequestDTO request) {
        Trabajo trabajo = trabajoRepository.findById(idTrabajo)
                .orElseThrow(() -> new ResourceNotFoundException("Trabajo no encontrado"));

        Usuario empleado = trabajo.getEmpleado().getUsuario();
        Usuario empleador = trabajo.getEmpleador().getUsuario();

        if (!empleado.getId().equals(idUsuario) && !empleador.getId().equals(idUsuario)) {
            throw new ForbiddenException("No participaste en este trabajo");
        }

        if (!TrabajoService.FINALIZADO.equals(trabajo.getEstado())) {
            throw new ConflictException("Podrás calificar cuando el trabajo esté finalizado");
        }

        if (calificacionRepository.existsByIdPostulacionIdAndIdCalificadorId(trabajo.getPostulacion().getId(), idUsuario)) {
            throw new ConflictException("Ya calificaste este trabajo");
        }

        Integer puntuacion = request.getPuntuacion();
        if (puntuacion == null || puntuacion < 1 || puntuacion > 5) {
            throw new BadRequestException("Elige de 1 a 5 estrellas.");
        }

        String comentario = request.getComentario() == null ? "" : request.getComentario().trim();
        if (comentario.length() < 5) {
            throw new BadRequestException("Escribe un comentario de al menos 5 caracteres.");
        }

        boolean soyEmpleado = empleado.getId().equals(idUsuario);

        Calificacion c = new Calificacion();
        c.setIdPostulacion(trabajo.getPostulacion());
        c.setIdCalificador(soyEmpleado ? empleado : empleador);
        c.setIdCalificado(soyEmpleado ? empleador : empleado);
        c.setPuntuacion(puntuacion);
        c.setComentario(comentario.length() > 1000 ? comentario.substring(0, 1000) : comentario);
        c.setFechaCalificacion(FechaPeru.hoy());

        return toResena(calificacionRepository.save(c));
    }

    @Transactional(readOnly = true)
    public CalificacionRequestDTO.Resumen resumenEmpleado(Long idEmpleado) {
        UsuarioEmpleado e = usuarioEmpleadoRepository.findById(idEmpleado)
                .orElseThrow(() -> new ResourceNotFoundException("Perfil no encontrado"));
        return resumenUsuario(e.getUsuario().getId());
    }

    @Transactional(readOnly = true)
    public CalificacionRequestDTO.Resumen resumenEmpleador(Long idEmpleador) {
        UsuarioEmpleador e = usuarioEmpleadorRepository.findById(idEmpleador)
                .orElseThrow(() -> new ResourceNotFoundException("Perfil no encontrado"));
        return resumenUsuario(e.getUsuario().getId());
    }

    @Transactional(readOnly = true)
    public CalificacionRequestDTO.Mio mio(Long idUsuario) {
        List<Calificacion> recibidas = calificacionRepository.findByIdCalificadoIdOrderByFechaCalificacionDescIdDesc(idUsuario);

        List<Trabajo> trabajos = (NegocioActivo.activo() ? java.util.Optional.<UsuarioEmpleado>empty() : usuarioEmpleadoRepository.findByUsuarioId(idUsuario))
                .map(e -> trabajoRepository.findByEmpleadoIdOrderByFechaInicioDesc(e.getId()))
                .orElseGet(() -> usuarioEmpleadorRepository.findByUsuarioId(idUsuario)
                        .map(e -> trabajoRepository.findByEmpleadorIdOrderByFechaInicioDesc(e.getId()))
                        .orElse(List.of()));

        List<CalificacionRequestDTO.PorCalificar> pendientes = trabajos.stream()
                .filter(t -> TrabajoService.FINALIZADO.equals(t.getEstado()))
                .filter(t -> !calificacionRepository.existsByIdPostulacionIdAndIdCalificadorId(t.getPostulacion().getId(), idUsuario))
                .map(t -> new CalificacionRequestDTO.PorCalificar(
                        t.getId(),
                        t.getPostulacion().getId(),
                        t.getOferta().getTitulo(),
                        t.getEmpleado().getUsuario().getId().equals(idUsuario)
                                ? trabajoService.personaEmpresa(t.getEmpleador())
                                : trabajoService.personaEmpleado(t.getEmpleado())))
                .toList();

        return new CalificacionRequestDTO.Mio(
                promedio(recibidas),
                recibidas.size(),
                pendientes,
                recibidas.stream().map(this::toResena).toList()
        );
    }

    @Transactional(readOnly = true)
    public List<ItemRanking> ranking(String tipo, String q, String rubro, String orden) {
        boolean empresas = !"EMPLEADOS".equalsIgnoreCase(tipo);
        Map<Long, List<Calificacion>> porUsuario = calificacionRepository.findAll().stream()
                .collect(Collectors.groupingBy(c -> c.getIdCalificado().getId(), LinkedHashMap::new, Collectors.toList()));

        List<ItemRanking> items = new ArrayList<>();

        porUsuario.forEach((idUsuario, lista) -> {
            if (empresas) {
                usuarioEmpleadorRepository.findByUsuarioId(idUsuario).ifPresent(e -> {
                    String nombre = TrabajoService.nombreEmpresa(e);
                    String cat = empleadorCategoriaRepository.findByEmpleadorId(e.getId()).stream()
                            .map(ec -> ec.getCategoria().getNombreCategoria()).findFirst().orElse(null);
                    items.add(new ItemRanking("EMPLEADOR", e.getId(), nombre, TrabajoService.iniciales(nombre),
                            e.getLogoEmpleador() != null && !e.getLogoEmpleador().isBlank(), cat, promedio(lista), lista.size()));
                });
            } else {
                usuarioEmpleadoRepository.findByUsuarioId(idUsuario).ifPresent(e -> {
                    String nombre = TrabajoService.nombreEmpleado(e);
                    String cat = empleadoCategoriaRepository.findByIdEmpleadoId(e.getId()).stream()
                            .map(ec -> ec.getIdCategoria().getNombreCategoria()).findFirst().orElse(null);
                    items.add(new ItemRanking("EMPLEADO", e.getId(), nombre, TrabajoService.iniciales(nombre),
                            e.getFotoPerfil() != null && !e.getFotoPerfil().isBlank(), cat, promedio(lista), lista.size()));
                });
            }
        });

        String filtro = q == null ? "" : q.trim().toLowerCase();

        Comparator<ItemRanking> comparador = "MAS_RESENAS".equalsIgnoreCase(orden)
                ? Comparator.comparingLong(ItemRanking::total).reversed().thenComparing(ItemRanking::promedio, Comparator.reverseOrder())
                : Comparator.comparing(ItemRanking::promedio, Comparator.reverseOrder()).thenComparing(Comparator.comparingLong(ItemRanking::total).reversed());

        return items.stream()
                .filter(i -> filtro.isEmpty() || i.nombre().toLowerCase().contains(filtro))
                .filter(i -> rubro == null || rubro.isBlank() || rubro.equalsIgnoreCase(i.rubro()))
                .sorted(comparador)
                .toList();
    }

    private CalificacionRequestDTO.Resumen resumenUsuario(Long idUsuario) {
        List<Calificacion> lista = calificacionRepository.findByIdCalificadoIdOrderByFechaCalificacionDescIdDesc(idUsuario);
        List<Integer> distribucion = new ArrayList<>();
        for (int estrellas = 5; estrellas >= 1; estrellas--) {
            final int e = estrellas;
            distribucion.add((int) lista.stream().filter(c -> c.getPuntuacion() == e).count());
        }
        return new CalificacionRequestDTO.Resumen(promedio(lista), lista.size(), distribucion,
                lista.stream().map(this::toResena).toList());
    }

    private Resena toResena(Calificacion c) {
        Long idAutor = c.getIdCalificador().getId();
        String autor = usuarioEmpleadoRepository.findByUsuarioId(idAutor)
                .map(TrabajoService::nombreEmpleado)
                .orElseGet(() -> usuarioEmpleadorRepository.findByUsuarioId(idAutor)
                        .map(TrabajoService::nombreEmpresa).orElse("Usuario"));

        return new Resena(
                c.getId(),
                autor,
                TrabajoService.iniciales(autor),
                c.getIdPostulacion().getIdOferta().getTitulo(),
                c.getPuntuacion(),
                c.getComentario(),
                c.getFechaCalificacion() == null ? null : c.getFechaCalificacion().format(FORMATO)
        );
    }

    private BigDecimal promedio(List<Calificacion> lista) {
        if (lista.isEmpty()) {
            return BigDecimal.ZERO;
        }
        double p = lista.stream().mapToInt(Calificacion::getPuntuacion).average().orElse(0);
        return BigDecimal.valueOf(p).setScale(1, RoundingMode.HALF_UP);
    }
}
