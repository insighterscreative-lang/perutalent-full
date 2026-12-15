package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.INSIGHTERS_PERU.Up.Work.Perusalen.dto.BusquedaDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BusquedaService {

    private static final int LIMITE = 30;

    private final NamedParameterJdbcTemplate jdbc;

    @Transactional(readOnly = true)
    public List<BusquedaDTO.Perfil> empleados(String texto, boolean visitante) {
        MapSqlParameterSource p = parametros(texto);
        String sql = """
                select e.id_empleado as id, e.nombre, e.apellido, e.foto_perfil as imagen,
                       e.descripcion, d.nombre_distrito as lugar,
                       (select avg(c.puntuacion) from calificacion c where c.id_calificado = e.id_usuario) as promedio,
                       (select count(*) from calificacion c where c.id_calificado = e.id_usuario) as total
                from usuario_empleado e
                left join distrito d on d.id_distrito = e.id_distrito
                where :q = '%%'
                   or lower(concat(concat(coalesce(e.nombre, ''), ' '), coalesce(e.apellido, ''))) like :q
                   or lower(coalesce(e.descripcion, '')) like :q
                   or exists (select 1 from empleado_categoria ec join categorias_trabajos ct on ct.id_categoria = ec.id_categoria
                              where ec.id_empleado = e.id_empleado and lower(ct.nombre_categoria) like :q)
                   or exists (select 1 from empleado_habilidad eh join habilidades h on h.id_habilidad = eh.id_habilidad
                              where eh.id_empleado = e.id_empleado and lower(h.nombre_habilidad) like :q)
                order by total desc, e.id_empleado desc
                limit :limite
                """;
        List<Map<String, Object>> filas = jdbc.queryForList(sql, p);
        Map<Long, List<String>> categorias = categorias(filas,
                "select ec.id_empleado as id, ct.nombre_categoria as nombre from empleado_categoria ec "
                        + "join categorias_trabajos ct on ct.id_categoria = ec.id_categoria where ec.id_empleado in (:ids)");
        List<BusquedaDTO.Perfil> lista = new ArrayList<>();
        for (Map<String, Object> f : filas) {
            Long id = numero(f.get("id"));
            String nombre = texto(f.get("nombre"));
            String apellido = texto(f.get("apellido"));
            if (visitante && !apellido.isBlank()) {
                apellido = apellido.trim().substring(0, 1).toUpperCase() + ".";
            }
            String completo = (nombre + " " + apellido).trim();
            lista.add(new BusquedaDTO.Perfil("EMPLEADO", id, completo, iniciales(nombre, apellido),
                    !texto(f.get("imagen")).isBlank(), texto(f.get("lugar")), recorte(texto(f.get("descripcion"))),
                    categorias.getOrDefault(id, List.of()), promedio(f.get("promedio")), numero(f.get("total"))));
        }
        return lista;
    }

    @Transactional(readOnly = true)
    public List<BusquedaDTO.Perfil> empleadores(String texto) {
        MapSqlParameterSource p = parametros(texto);
        String sql = """
                select r.id_empleador as id,
                       case when coalesce(r.nombre_comercial, '') <> '' then r.nombre_comercial else r.razon_social end as nombre,
                       r.logo_empleador as imagen, r.descripcion_negocio as descripcion,
                       (select avg(c.puntuacion) from calificacion c where c.id_calificado = r.id_usuario) as promedio,
                       (select count(*) from calificacion c where c.id_calificado = r.id_usuario) as total
                from usuario_empleador r
                where :q = '%%'
                   or lower(coalesce(r.nombre_comercial, '')) like :q
                   or lower(coalesce(r.razon_social, '')) like :q
                   or lower(coalesce(r.descripcion_negocio, '')) like :q
                   or exists (select 1 from empleador_categoria ec join categorias_trabajos ct on ct.id_categoria = ec.id_categoria
                              where ec.id_empleador = r.id_empleador and lower(ct.nombre_categoria) like :q)
                order by total desc, r.id_empleador desc
                limit :limite
                """;
        List<Map<String, Object>> filas = jdbc.queryForList(sql, p);
        Map<Long, List<String>> categorias = categorias(filas,
                "select ec.id_empleador as id, ct.nombre_categoria as nombre from empleador_categoria ec "
                        + "join categorias_trabajos ct on ct.id_categoria = ec.id_categoria where ec.id_empleador in (:ids)");
        List<BusquedaDTO.Perfil> lista = new ArrayList<>();
        for (Map<String, Object> f : filas) {
            Long id = numero(f.get("id"));
            String nombre = texto(f.get("nombre"));
            List<String> cats = categorias.getOrDefault(id, List.of());
            lista.add(new BusquedaDTO.Perfil("EMPLEADOR", id, nombre, iniciales(nombre, ""),
                    !texto(f.get("imagen")).isBlank(), cats.isEmpty() ? "" : cats.get(0),
                    recorte(texto(f.get("descripcion"))), cats, promedio(f.get("promedio")), numero(f.get("total"))));
        }
        return lista;
    }

    private MapSqlParameterSource parametros(String texto) {
        String limpio = texto == null ? "" : texto.trim().toLowerCase();
        if (limpio.length() > 60) {
            limpio = limpio.substring(0, 60);
        }
        limpio = limpio.replace("\\", "").replace("%", "").replace("_", "");
        return new MapSqlParameterSource().addValue("q", "%" + limpio + "%").addValue("limite", LIMITE);
    }

    private Map<Long, List<String>> categorias(List<Map<String, Object>> filas, String sql) {
        Map<Long, List<String>> mapa = new LinkedHashMap<>();
        if (filas.isEmpty()) {
            return mapa;
        }
        List<Long> ids = filas.stream().map(f -> numero(f.get("id"))).toList();
        for (Map<String, Object> f : jdbc.queryForList(sql, new MapSqlParameterSource("ids", ids))) {
            mapa.computeIfAbsent(numero(f.get("id")), k -> new ArrayList<>()).add(texto(f.get("nombre")));
        }
        return mapa;
    }

    private static Long numero(Object o) {
        return o instanceof Number n ? n.longValue() : 0L;
    }

    private static Double promedio(Object o) {
        return o instanceof Number n ? Math.round(n.doubleValue() * 10) / 10.0 : null;
    }

    private static String texto(Object o) {
        return o == null ? "" : o.toString();
    }

    private static String recorte(String s) {
        String t = s.replaceAll("\\s+", " ").trim();
        return t.length() > 160 ? t.substring(0, 157).trim() + "…" : t;
    }

    private static String iniciales(String a, String b) {
        String x = a.isBlank() ? "" : a.trim().substring(0, 1);
        String y = b.isBlank() ? "" : b.trim().substring(0, 1);
        if (y.isEmpty() && a.trim().length() > 1) {
            y = a.trim().substring(1, 2);
        }
        return (x + y).toUpperCase();
    }
}
