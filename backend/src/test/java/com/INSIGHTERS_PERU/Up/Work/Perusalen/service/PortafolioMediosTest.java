package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.mock.web.MockMultipartFile;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.PerfilExtraDTO;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.exception.ConflictException;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.PiezaArchivo;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.PiezaPortafolio;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.Usuario;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.PiezaArchivoRepository;
import com.INSIGHTERS_PERU.Up.Work.Perusalen.repository.PiezaPortafolioRepository;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PortafolioMediosTest {

    @Mock PiezaPortafolioRepository piezaRepository;
    @Mock PiezaArchivoRepository archivoRepository;
    @Mock S3StorageService s3;
    @InjectMocks PerfilExtraService service;

    private final List<PiezaArchivo> extras = new ArrayList<>();
    private final AtomicLong ids = new AtomicLong(100);
    private PiezaPortafolio pieza;

    @BeforeEach
    void preparar() {
        Usuario u = new Usuario();
        u.setId(7L);
        pieza = new PiezaPortafolio();
        pieza.setId(1L);
        pieza.setUsuario(u);
        pieza.setTipo("ARCHIVO");
        pieza.setArchivoKey("portada");
        pieza.setContentType("image/png");
        when(piezaRepository.findById(1L)).thenReturn(Optional.of(pieza));
        when(piezaRepository.save(any())).thenAnswer(i -> i.getArgument(0));
        when(s3.subirArchivoGeneral(any(), anyLong(), eq("portafolio"))).thenAnswer(i -> "k" + ids.incrementAndGet());
        when(archivoRepository.findByPiezaIdOrderByOrdenAscIdAsc(1L)).thenAnswer(i -> new ArrayList<>(extras));
        when(archivoRepository.countByPiezaId(1L)).thenAnswer(i -> (long) extras.size());
        when(archivoRepository.save(any())).thenAnswer(i -> {
            PiezaArchivo a = i.getArgument(0);
            a.setId(ids.incrementAndGet());
            extras.add(a);
            return a;
        });
        org.mockito.Mockito.doAnswer(i -> extras.remove((PiezaArchivo) i.getArgument(0))).when(archivoRepository).delete(any());
    }

    private MockMultipartFile video() {
        return new MockMultipartFile("archivo", "clip.mp4", "video/mp4", new byte[] {1, 2, 3});
    }

    @Test
    void agregaVariosYRespetaElLimite() {
        PerfilExtraDTO.Pieza r = null;
        for (int i = 0; i < 9; i++) r = service.agregarMedio(7L, 1L, video());
        assertEquals(10, r.medios().size());
        assertEquals(0L, r.medios().get(0).id());
        assertThrows(ConflictException.class, () -> service.agregarMedio(7L, 1L, video()));
    }

    @Test
    void quitarPortadaPasaLaSiguiente() {
        service.agregarMedio(7L, 1L, video());
        String siguiente = extras.get(0).getArchivoKey();
        PerfilExtraDTO.Pieza r = service.quitarMedio(7L, 1L, 0L);
        assertEquals(siguiente, pieza.getArchivoKey());
        assertEquals("video/mp4", pieza.getContentType());
        assertEquals(1, r.medios().size());
        assertThrows(ConflictException.class, () -> service.quitarMedio(7L, 1L, 0L));
    }

    @Test
    void piezaConEnlaceNoLlevaArchivos() {
        pieza.setTipo("ENLACE");
        assertThrows(ConflictException.class, () -> service.agregarMedio(7L, 1L, video()));
    }
}
