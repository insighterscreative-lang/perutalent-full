package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;

import org.junit.jupiter.api.Test;

class FiltroMemoriaLargaTest {

    private final FiltroContactoService filtro = new FiltroContactoService();

    private String accion(String msg, String... historial) {
        return filtro.analizar(msg, List.of(), true, List.of(historial)).accion();
    }

    @Test
    void frenaNumeroArmadoEnDiasDistintos() {
        assertEquals("frenar", accion("017", "983", "ok mañana te paso avance", "listo el logo", "519"));
        assertEquals("frenar", accion("017", "98", "hola", "35", "que tal", "19"));
        assertEquals("frenar", accion("cero uno siete", "nueve ocho tres", "gracias", "cinco uno nueve"));
    }

    @Test
    void noFrenaNumerosNormales() {
        assertEquals("enviar", accion("12", "cuanto?", "1500", "3", "son 2 entregas"));
        assertEquals("enviar", accion("2", "500", "3", "15", "20"));
        assertEquals("enviar", accion("01", "98", "35", "19000"));
    }
}
