package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import java.io.IOException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import jakarta.annotation.PreDestroy;

/** Avisos en vivo del chat (mensajes nuevos, leídos y "escribiendo") mediante Server-Sent Events. */
@Service
public class ChatEnVivoService {

    private static final long DURACION_CONEXION_MS = 30L * 60 * 1000;
    private static final long DURACION_TICKET_MS = 60_000;
    private static final int MAX_CONEXIONES_POR_USUARIO = 8;

    private record Ticket(Long idUsuario, long vence) {}

    private final Map<Long, List<SseEmitter>> conexiones = new ConcurrentHashMap<>();
    private final Map<String, Ticket> tickets = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final ScheduledExecutorService latido = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "chat-en-vivo");
        t.setDaemon(true);
        return t;
    });

    public ChatEnVivoService() {
        latido.scheduleAtFixedRate(this::latir, 25, 25, TimeUnit.SECONDS);
    }

    /** Ticket de un solo uso para abrir la conexión sin poner el token en la dirección. */
    public String crearTicket(Long idUsuario) {
        long ahora = System.currentTimeMillis();
        tickets.values().removeIf(t -> t.vence() < ahora);
        byte[] b = new byte[24];
        random.nextBytes(b);
        String ticket = Base64.getUrlEncoder().withoutPadding().encodeToString(b);
        tickets.put(ticket, new Ticket(idUsuario, ahora + DURACION_TICKET_MS));
        return ticket;
    }

    public Long usarTicket(String ticket) {
        if (ticket == null) return null;
        Ticket t = tickets.remove(ticket);
        if (t == null || t.vence() < System.currentTimeMillis()) return null;
        return t.idUsuario();
    }

    public SseEmitter conectar(Long idUsuario) {
        SseEmitter emitter = new SseEmitter(DURACION_CONEXION_MS);
        List<SseEmitter> lista = conexiones.computeIfAbsent(idUsuario, k -> new CopyOnWriteArrayList<>());
        while (lista.size() >= MAX_CONEXIONES_POR_USUARIO) {
            SseEmitter vieja = lista.remove(0);
            vieja.complete();
        }
        lista.add(emitter);
        Runnable quitar = () -> quitar(idUsuario, emitter);
        emitter.onCompletion(quitar);
        emitter.onTimeout(quitar);
        emitter.onError(e -> quitar.run());
        enviar(idUsuario, emitter, "conectado", Map.of());
        return emitter;
    }

    /** Envía el aviso cuando la transacción actual se confirma (o al instante si no hay transacción). */
    public void avisarAlConfirmar(Long idUsuario, String evento, Map<String, Object> datos) {
        if (idUsuario == null) return;
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    avisar(idUsuario, evento, datos);
                }
            });
        } else {
            avisar(idUsuario, evento, datos);
        }
    }

    public void avisar(Long idUsuario, String evento, Map<String, Object> datos) {
        List<SseEmitter> lista = conexiones.get(idUsuario);
        if (lista == null) return;
        for (SseEmitter e : lista) {
            enviar(idUsuario, e, evento, datos);
        }
    }

    private void enviar(Long idUsuario, SseEmitter e, String evento, Object datos) {
        try {
            e.send(SseEmitter.event().name(evento).data(datos, MediaType.APPLICATION_JSON));
        } catch (IOException | IllegalStateException ex) {
            quitar(idUsuario, e);
        }
    }

    private void latir() {
        conexiones.forEach((id, lista) -> {
            for (SseEmitter e : lista) {
                try {
                    e.send(SseEmitter.event().comment("ok"));
                } catch (IOException | IllegalStateException ex) {
                    quitar(id, e);
                }
            }
        });
    }

    private void quitar(Long idUsuario, SseEmitter e) {
        List<SseEmitter> lista = conexiones.get(idUsuario);
        if (lista != null) {
            lista.remove(e);
            if (lista.isEmpty()) conexiones.remove(idUsuario, lista);
        }
    }

    @PreDestroy
    void cerrar() {
        latido.shutdownNow();
        conexiones.values().forEach(l -> l.forEach(SseEmitter::complete));
    }
}
