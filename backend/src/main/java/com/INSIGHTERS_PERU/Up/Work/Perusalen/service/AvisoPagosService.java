package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.PagoTrabajo;

import lombok.RequiredArgsConstructor;

/** Avisa al equipo de Pacta cuando hay un pago listo para transferir al freelancer. */
@Service
@RequiredArgsConstructor
public class AvisoPagosService {

    private final EmailService emailService;

    @Value("${app.support-email:insighters.creative@gmail.com}")
    private String correoEquipo;

    public void pagoPorLiberar(PagoTrabajo pago) {
        try {
            emailService.enviarPagoPorLiberar(correoEquipo, pago);
        } catch (Exception e) {
            System.out.println("No se pudo avisar el pago por liberar: " + e.getMessage());
        }
    }
}
