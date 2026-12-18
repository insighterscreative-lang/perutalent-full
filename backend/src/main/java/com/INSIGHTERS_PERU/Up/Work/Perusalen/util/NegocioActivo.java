package com.INSIGHTERS_PERU.Up.Work.Perusalen.util;

import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** Lee el negocio con el que la persona está actuando, enviado en la cabecera X-Negocio. */
public final class NegocioActivo {

    public static final String CABECERA = "X-Negocio";

    private NegocioActivo() {}

    /** La persona está usando Pacta como uno de sus negocios. */
    public static boolean activo() {
        return idSolicitado() != null;
    }

    public static Long idSolicitado() {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs)) {
            return null;
        }
        String valor = attrs.getRequest().getHeader(CABECERA);
        if (valor == null || valor.isBlank()) {
            return null;
        }
        try {
            return Long.parseLong(valor.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
