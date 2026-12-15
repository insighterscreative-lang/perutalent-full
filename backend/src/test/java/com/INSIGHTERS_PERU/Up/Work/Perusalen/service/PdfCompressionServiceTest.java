package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.junit.jupiter.api.Test;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PdfCompressionServiceTest {

    private final PdfCompressionService servicio = new PdfCompressionService();

    @Test
    void cvLivianoSeDejaIgual() throws Exception {
        byte[] pdf = crearPdfConImagen(300, 300);

        assertArrayEquals(pdf, servicio.ajustarCvAlLimite(pdf));
    }

    @Test
    void cvPesadoPorImagenSeComprimeBajoElLimite() throws Exception {
        byte[] pdf = crearPdfConImagen(2400, 3300);
        assertTrue(pdf.length > PdfCompressionService.MAX_CV_BYTES, "el PDF de prueba debe superar 5 MB");

        byte[] resultado = servicio.ajustarCvAlLimite(pdf);

        assertTrue(resultado.length <= PdfCompressionService.MAX_CV_BYTES);
        try (PDDocument documento = Loader.loadPDF(resultado)) {
            assertEquals(1, documento.getNumberOfPages());
        }
    }

    @Test
    void archivoQueNoEsPdfDaErrorClaro() {
        byte[] basura = new byte[(int) PdfCompressionService.MAX_CV_BYTES + 10];

        RuntimeException error = assertThrows(RuntimeException.class, () -> servicio.ajustarCvAlLimite(basura));
        assertTrue(error.getMessage().contains("PDF válido"));
    }

    /** Imagen con ruido: un PNG así pesa mucho, como un escaneo guardado sin compresión. */
    private byte[] crearPdfConImagen(int ancho, int alto) throws Exception {
        BufferedImage imagen = new BufferedImage(ancho, alto, BufferedImage.TYPE_INT_RGB);
        Random random = new Random(7);
        for (int y = 0; y < alto; y++) {
            for (int x = 0; x < ancho; x++) {
                int gris = 200 + random.nextInt(56);
                imagen.setRGB(x, y, (gris << 16) | (gris << 8) | gris);
            }
        }

        try (PDDocument documento = new PDDocument()) {
            PDPage pagina = new PDPage(PDRectangle.A4);
            documento.addPage(pagina);
            PDImageXObject pdImagen = LosslessFactory.createFromImage(documento, imagen);

            try (PDPageContentStream contenido = new PDPageContentStream(documento, pagina)) {
                contenido.drawImage(pdImagen, 0, 0, PDRectangle.A4.getWidth(), PDRectangle.A4.getHeight());
            }

            ByteArrayOutputStream salida = new ByteArrayOutputStream();
            documento.save(salida);
            return salida.toByteArray();
        }
    }
}
