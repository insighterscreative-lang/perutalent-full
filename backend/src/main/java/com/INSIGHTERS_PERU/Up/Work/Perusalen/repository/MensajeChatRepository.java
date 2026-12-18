package com.INSIGHTERS_PERU.Up.Work.Perusalen.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.model.entity.MensajeChat;

public interface MensajeChatRepository extends JpaRepository<MensajeChat, Long> {

    /** Solo el texto de los mensajes de un autor en una conversación, del más antiguo al más nuevo. */
    @Query("select m.texto from MensajeChat m where m.postulacion.id = :idPostulacion and m.autor.id = :idAutor "
            + "and m.texto is not null order by m.fecha asc, m.id asc")
    List<String> textosDelAutor(@Param("idPostulacion") Long idPostulacion, @Param("idAutor") Long idAutor);

    List<MensajeChat> findByPostulacionIdOrderByFechaAscIdAsc(Long idPostulacion);

    /** Últimos mensajes de texto de una persona en el chat, del más nuevo al más antiguo. */
    List<MensajeChat> findTop15ByPostulacionIdAndAutorIdAndFechaAfterAndTextoIsNotNullOrderByFechaDescIdDesc(
            Long idPostulacion, Long idAutor, LocalDateTime desde);

    Optional<MensajeChat> findFirstByPostulacionIdOrderByFechaDescIdDesc(Long idPostulacion);

    long countByPostulacionIdAndAutorIdNotAndLeidoFalse(Long idPostulacion, Long idAutor);

    @Modifying
    @Query("UPDATE MensajeChat m SET m.leido = true WHERE m.postulacion.id = :idPostulacion AND m.autor.id <> :idUsuario AND m.leido = false")
    int marcarLeidos(@Param("idPostulacion") Long idPostulacion, @Param("idUsuario") Long idUsuario);

    @Modifying
    @Query("DELETE FROM MensajeChat m WHERE m.postulacion.idOferta.id = :idOferta")
    void deleteByOfertaId(@Param("idOferta") Long idOferta);
}
