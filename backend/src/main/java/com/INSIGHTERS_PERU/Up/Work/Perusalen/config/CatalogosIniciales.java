package com.INSIGHTERS_PERU.Up.Work.Perusalen.config;

import javax.sql.DataSource;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Carga una sola vez los catálogos completos (categorías, habilidades, herramientas y ubigeo del Perú)
 * cuando la base es PostgreSQL y aún no tiene todos los distritos. El script no duplica nada.
 */
@Component
public class CatalogosIniciales implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(CatalogosIniciales.class);

    private final DataSource dataSource;
    private final TransactionTemplate transaccion;

    public CatalogosIniciales(DataSource dataSource, TransactionTemplate transaccion) {
        this.dataSource = dataSource;
        this.transaccion = transaccion;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            JdbcTemplate jdbc = new JdbcTemplate(dataSource);
            String motor = jdbc.execute((java.sql.Connection c) -> c.getMetaData().getDatabaseProductName());
            if (motor == null || !motor.toLowerCase().contains("postgres")) return;
            Long distritos = jdbc.queryForObject("select count(*) from distrito", Long.class);
            if (distritos != null && distritos >= 1800) return;
            transaccion.executeWithoutResult(st -> {
                ResourceDatabasePopulator script = new ResourceDatabasePopulator(new ClassPathResource("db/catalogos-peru.sql"));
                script.setSqlScriptEncoding("UTF-8");
                script.execute(dataSource);
            });
            log.info("Catálogos cargados: {} distritos", jdbc.queryForObject("select count(*) from distrito", Long.class));
        } catch (Exception e) {
            log.error("No se pudieron cargar los catálogos: {}", e.getMessage());
        }
    }
}
