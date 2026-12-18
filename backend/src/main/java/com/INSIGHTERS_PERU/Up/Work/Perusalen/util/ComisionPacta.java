package com.INSIGHTERS_PERU.Up.Work.Perusalen.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Comisión de Pacta por trabajo, según el monto: hasta S/500 15%, hasta S/2000 10%, más 5%. */
public final class ComisionPacta {

    private static final BigDecimal TRAMO_1 = new BigDecimal("500");
    private static final BigDecimal TRAMO_2 = new BigDecimal("2000");

    private ComisionPacta() {}

    public static BigDecimal porcentaje(BigDecimal monto) {
        if (monto.compareTo(TRAMO_1) <= 0) return new BigDecimal("15");
        if (monto.compareTo(TRAMO_2) <= 0) return new BigDecimal("10");
        return new BigDecimal("5");
    }

    public static BigDecimal comision(BigDecimal monto) {
        return monto.multiply(porcentaje(monto)).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
    }
}
