package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.cos.COSBase;
import org.apache.pdfbox.cos.COSName;
import org.apache.pdfbox.pdfwriter.compress.CompressParameters;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDResources;
import org.apache.pdfbox.pdmodel.graphics.PDXObject;
import org.apache.pdfbox.pdmodel.graphics.form.PDFormXObject;
import org.apache.pdfbox.pdmodel.graphics.image.JPEGFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.IdentityHashMap;
import java.util.Map;
import java.util.Set;

/**
 * Reduce el peso de un CV en PDF recomprimiendo sus imágenes pesadas como JPG
 * con una resolución razonable. El texto, las fuentes y los enlaces no se tocan,
 * así que el CV sigue siendo seleccionable y legible.
 */
@Service
public class PdfCompressionService {

    /** Peso máximo final que se guarda en S3. */
    public static final long MAX_CV_BYTES = 5L * 1024 * 1024;

    /** Imágenes más livianas que esto se dejan como están. */
    private static final long MIN_IMAGEN_A_COMPRIMIR = 80L * 1024;

    /** Intentos de compresión, de más suave a más fuerte: lado máximo en píxeles y calidad JPG. */
    private static final int[][] NIVELES = {
            {1700, 80},
            {1300, 70},
            {1000, 60},
            {800, 50}
    };

    /**
     * Devuelve el PDF tal cual si ya pesa 5 MB o menos. Si pesa más, lo comprime
     * por niveles hasta que entre en el límite. Si ni así entra, lanza un error claro.
     */
    public byte[] ajustarCvAlLimite(byte[] pdfOriginal) {
        if (pdfOriginal.length <= MAX_CV_BYTES) {
            return pdfOriginal;
        }

        byte[] mejor = pdfOriginal;

        for (int[] nivel : NIVELES) {
            byte[] comprimido = comprimir(pdfOriginal, nivel[0], nivel[1] / 100f);

            if (comprimido.length < mejor.length) {
                mejor = comprimido;
            }

            if (mejor.length <= MAX_CV_BYTES) {
                return mejor;
            }
        }

        throw new RuntimeException(
                "Tu CV pesa demasiado incluso después de optimizarlo. Sube una versión de máximo 5 MB."
        );
    }

    byte[] comprimir(byte[] pdf, int ladoMaximo, float calidad) {
        try (PDDocument documento = Loader.loadPDF(pdf)) {
            if (documento.isEncrypted()) {
                documento.setAllSecurityToBeRemoved(true);
            }

            Map<COSBase, PDImageXObject> reemplazos = new IdentityHashMap<>();
            Set<COSBase> formulariosVisitados = java.util.Collections.newSetFromMap(new IdentityHashMap<>());

            for (PDPage pagina : documento.getPages()) {
                procesarRecursos(documento, pagina.getResources(), ladoMaximo, calidad, reemplazos, formulariosVisitados);
            }

            ByteArrayOutputStream salida = new ByteArrayOutputStream();
            documento.save(salida, CompressParameters.DEFAULT_COMPRESSION);
            return salida.toByteArray();

        } catch (IOException e) {
            throw new RuntimeException("No pudimos procesar tu CV. Verifica que sea un PDF válido.");
        }
    }

    private void procesarRecursos(
            PDDocument documento,
            PDResources recursos,
            int ladoMaximo,
            float calidad,
            Map<COSBase, PDImageXObject> reemplazos,
            Set<COSBase> formulariosVisitados
    ) throws IOException {
        if (recursos == null) {
            return;
        }

        for (COSName nombre : recursos.getXObjectNames()) {
            PDXObject xObject;

            try {
                xObject = recursos.getXObject(nombre);
            } catch (IOException e) {
                continue;
            }

            if (xObject instanceof PDImageXObject imagen) {
                COSBase clave = imagen.getCOSObject();
                PDImageXObject nueva = reemplazos.get(clave);

                if (nueva == null && !reemplazos.containsKey(clave)) {
                    nueva = recomprimirImagen(documento, imagen, ladoMaximo, calidad);
                    reemplazos.put(clave, nueva);
                }

                if (nueva != null) {
                    recursos.put(nombre, nueva);
                }

            } else if (xObject instanceof PDFormXObject formulario
                    && formulariosVisitados.add(formulario.getCOSObject())) {
                procesarRecursos(documento, formulario.getResources(), ladoMaximo, calidad, reemplazos, formulariosVisitados);
            }
        }
    }

    /** Devuelve la imagen nueva, o null si conviene dejar la original. */
    private PDImageXObject recomprimirImagen(
            PDDocument documento,
            PDImageXObject imagen,
            int ladoMaximo,
            float calidad
    ) {
        try {
            if (imagen.isStencil() || imagen.getBitsPerComponent() == 1) {
                return null;
            }

            long pesoActual = imagen.getCOSObject().getLength();
            int ancho = imagen.getWidth();
            int alto = imagen.getHeight();
            int ladoMayor = Math.max(ancho, alto);

            if (pesoActual < MIN_IMAGEN_A_COMPRIMIR && ladoMayor <= ladoMaximo) {
                return null;
            }

            // Leer imágenes enormes ya reducidas para no gastar memoria del servidor.
            int submuestreo = Math.max(1, ladoMayor / (ladoMaximo * 2));
            BufferedImage original = imagen.getImage(null, submuestreo);

            double escala = Math.min(1.0, (double) ladoMaximo / Math.max(original.getWidth(), original.getHeight()));
            int nuevoAncho = Math.max(1, (int) Math.round(original.getWidth() * escala));
            int nuevoAlto = Math.max(1, (int) Math.round(original.getHeight() * escala));

            // Fondo blanco: el JPG no tiene transparencia y el CV va sobre papel blanco.
            BufferedImage rgb = new BufferedImage(nuevoAncho, nuevoAlto, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = rgb.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, nuevoAncho, nuevoAlto);
            g.drawImage(original, 0, 0, nuevoAncho, nuevoAlto, null);
            g.dispose();
            original.flush();

            PDImageXObject nueva = JPEGFactory.createFromImage(documento, rgb, calidad);
            rgb.flush();

            if (nueva.getCOSObject().getLength() >= pesoActual) {
                return null;
            }

            return nueva;

        } catch (Exception | OutOfMemoryError e) {
            // Si una imagen no se puede leer, se deja la original y se sigue con las demás.
            return null;
        }
    }
}
