package com.INSIGHTERS_PERU.Up.Work.Perusalen.service;

import java.text.Normalizer;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

/**
 * Detecta datos de contacto o de pago fuera de la plataforma escritos en texto libre,
 * incluso cuando se intentan disfrazar (números en palabras, separados, links escritos
 * con "punto com", redes sociales con letras separadas, etc.).
 */
@Service
public class FiltroContactoService {

    public static final String MOTIVO_TELEFONO = "un número de teléfono";
    public static final String MOTIVO_ENLACE = "un enlace";
    public static final String MOTIVO_CORREO = "un correo";
    public static final String MOTIVO_RED = "un dato de contacto o una red social";
    public static final String MOTIVO_PAGO = "un medio de pago fuera de Pacta";
    public static final String MOTIVO_FUERA = "un trato fuera de Pacta";
    public static final String MOTIVO_DIRECCION = "una dirección";
    /** Parte de un número enviado en pedazos: se frena sin contar como intento. */
    public static final String MOTIVO_NUMERO_EN_PARTES = "parte de un número de teléfono";
    /** Parte de un correo o enlace enviado en pedazos: se frena sin contar como intento. */
    public static final String MOTIVO_CORREO_EN_PARTES = "parte de un correo o enlace";

    public static boolean esLeve(String motivo) {
        return MOTIVO_NUMERO_EN_PARTES.equals(motivo) || MOTIVO_CORREO_EN_PARTES.equals(motivo);
    }

    private static final Pattern PIEZA_CORREO = Pattern.compile(
            "^\\s*(@|\\(at\\)|\\[at\\]|arroba|at|punto|dot|\\.?\\s*(com|pe|net|org|io|co|app)|punto\\s*(com|pe|net|org)|www\\.?|https?:?/*)\\s*$");
    private static final Pattern TIENE_PIEZA = Pattern.compile("@|arroba|\\(at\\)|www|https?|^\\s*(\\.|punto|dot)");

    private static final Map<String, String> NUMEROS = Map.ofEntries(
            Map.entry("cero", "0"), Map.entry("zero", "0"),
            Map.entry("uno", "1"), Map.entry("una", "1"), Map.entry("one", "1"),
            Map.entry("dos", "2"), Map.entry("two", "2"),
            Map.entry("tres", "3"), Map.entry("three", "3"),
            Map.entry("cuatro", "4"), Map.entry("four", "4"),
            Map.entry("cinco", "5"), Map.entry("five", "5"),
            Map.entry("seis", "6"), Map.entry("six", "6"),
            Map.entry("siete", "7"), Map.entry("seven", "7"),
            Map.entry("ocho", "8"), Map.entry("eight", "8"),
            Map.entry("nueve", "9"), Map.entry("nine", "9"),
            Map.entry("diez", "10"), Map.entry("ten", "10")
    );

    private static final Pattern FECHA = Pattern.compile("\\b\\d{1,2}\\s*[/.-]\\s*\\d{1,2}\\s*[/.-]\\s*\\d{2,4}\\b");
    private static final Pattern HORA = Pattern.compile("\\b\\d{1,2}\\s*:\\s*\\d{2}\\b");
    private static final Pattern MONTO = Pattern.compile("(s/|s/\\.|soles|\\$|usd|pen)\\s*\\d[\\d.,\\s]*|\\d[\\d.,]*\\s*(soles|lucas|dolares|usd)");
    private static final Pattern TOKEN = Pattern.compile("[\\p{L}]+|\\d+|[^\\p{L}\\d]+");
    private static final Pattern PREFIJO = Pattern.compile("\\+\\s*5\\s*1|\\(\\s*0?1\\s*\\)|\\b9\\d{4}\\s+\\d{4}\\b|\\b9\\d{3}\\s+\\d{5}\\b");

    private static final Pattern URL = Pattern.compile(
            "(https?\\s*:\\s*/\\s*/|www\\s*\\.|\\b[a-z0-9-]{2,}\\s*\\.\\s*(com|pe|net|org|io|me|co|app|link|ly|gl|gle|site|online|store|shop|info|xyz|tv|la|es|us|ai|dev|page|bio|to|cc)\\b"
            + "|\\bwww\\s+[a-z0-9]{3,}\\s+(com|pe|net|org)\\b|wa\\s*\\.\\s*me|t\\s*\\.\\s*me|bit\\s*\\.\\s*ly|linktr|maps\\s*\\.|goo\\s*\\.\\s*gl)");
    private static final Pattern PUNTO_COM = Pattern.compile(
            "\\b(punto|dot|pto)\\s*(com|pe|net|org|io|me|co|app)\\b|\\(\\s*\\.\\s*\\)|\\[\\s*\\.\\s*\\]");
    private static final Pattern CORREO = Pattern.compile(
            "[a-z0-9._%+-]+\\s*(@|\\(at\\)|\\[at\\]|\\barroba\\b|\\bat\\b)\\s*[a-z0-9.-]+\\s*(\\.|\\bpunto\\b|\\bdot\\b)\\s*[a-z]{2,}");
    private static final Pattern ARROBA_USUARIO = Pattern.compile("(^|\\s)@\\s*[a-z0-9._]{3,}|\\barroba\\s+[a-z0-9._]{3,}");

    private static final List<String> REDES_LARGAS = List.of(
            "whatsapp", "whatsap", "watsap", "wasap", "wassap", "guasap", "wazap", "whats", "wasa", "wassa", "wasza", "uatsap", "uasap", "wtsp", "wsap", "wapp", "wats",
            "telegram", "messenger", "discord", "skype", "gmail", "hotmail", "outlook", "yahoo", "icloud", "signal");
    /** Redes que se pueden nombrar por trabajo (post para Instagram); solo bloquean con intención de contacto. */
    private static final String SOCIALES = "(instagram|insta|ig|facebook|face|feis|fbk|fb|tiktok|tik\\s*tok|linkedin|twitter|tuiter|threads|snapchat|youtube|pinterest|x)";
    private static final Pattern SOCIAL_INTENCION = Pattern.compile(
            
  "\\b(mi|tu|su|nuestro|nuestra)\\s+(cuenta\\s+de\\s+|perfil\\s+de\\s+|usuario\\s+de\\s+)?" + SOCIALES + "\\b"
            + "|\\b(en|por|al)\\s+(mi|tu)\\s+" + SOCIALES + "\\b"
            + "|\\b(busca|sigue|agrega|escribe|habla|manda|ubica|encuentra|contacta|stalkea|siga|agregue|escriba|hable)(me|nos)\\s+(\\w+\\s+){0,2}(en|por|al)\\s+(el\\s+|la\\s+)?" + SOCIALES + "\\b"
            + "|\\b" + SOCIALES + "\\s*:\\s*\\S+"
            + "|\\b(te\\s+)?sig(o|ueme|amonos)\\s+en\\b");
    private static final Pattern REDES_CORTAS = Pattern.compile(
            "\\b(kontactame|kontacto|guasa|guasapp?|wsp|wpp|wa|tg|correo|email|e-mail|mail|telf|tlf|llamame|escribeme|escribime|agregame|contactame|whatsapeame|marcame)\\b");
    private static final Pattern FRASE_CONTACTO = Pattern.compile(
            "\\b(mi|tu|su|al|te paso|pasame|pasa|dame|manda|mandame|envia|enviame)\\s+(numero|nro|celular|celu|cel|telefono|tele|fono|movil|wsp|whatsapp|correo|email|insta|ig|usuario|user|perfil|arroba|contacto)\\b"
            + "|\\b(red|app|aplicacion)(\\s+social)?\\s+(del|de\\s+la|de\\s+los|de)\\s+(pajar\\w*|camar\\w*|corazon\\w*|foto\\w*|mensaj\\w*|chat\\w*|video\\w*|telefon\\w*|verde|azul|celeste)"
            + "|\\b(app|aplicacion|red)\\s+(verde|azul|celeste|de\\s+mensajes)\\b"
            + "|\\bbusca(me|nos)?\\s+(mi\\s+nombre|como|en)\\b|\\b(sigueme|agregame|escribeme|hablame|ubicame)\\s+(en|al|por|como)\\b"
            + "|\\b(audio|nota\\s+de\\s+voz|videollamada|llamada)\\s+(por|al|en)\\b|\\ben\\s+google\\b|\\bpor\\s+(chat\\s+|mensaje\\s+)?(dm|md|inbox|priv|privado|interno)\\b|\\b(hablemos|sigamos|seguimos|conversemos|escribeme)\\s+(por|al|en)\\s+(chat\\s+)?privad\\w*"
            + "|\\b(hablemos|conversemos|sigamos|seguimos|coordinemos|coordinamos|hablamos|conversamos)\\s+(por|x|en|fuera|afuera)\\b"
            + "|\\b(por|x)\\s+(fuera|afuera|privado|interno|otro\\s+lado|otra\\s+app|otro\\s+medio)\\b|\\bfuera\\s+de\\s+(pacta|la\\s+(app|pagina|plataforma))\\b");
    private static final Pattern PAGO = Pattern.compile(
            "\\b(depositame|depositarte|deposito\\s+a\\s+tu|transfiereme|transferirte|te\\s+transfiero|te\\s+deposito|yape|yapeo|yapear|yapeame|plin|plinear|tunki|lukita|agora|bim|paypal|western(\\s*union)?|moneygram|binance|cripto|usdt"
            + "|cuenta\\s+(bancaria|de\\s+ahorros|corriente|interbancaria)|cci|nro\\s+de\\s+cuenta|numero\\s+de\\s+cuenta"
            + "|transferencia\\s+directa|deposito\\s+directo|pago\\s+directo|te\\s+pago\\s+(directo|aparte|por\\s+fuera)"
            + "|(pag\\w*|cobr\\w*|doy|das|dar|recibo|acepto)\\s+(\\w+\\s+)?(en\\s+)?(efectivo|cash)"
            + "|(deposit\\w*|transfi\\w*|abon\\w*|yape\\w*|plin\\w*|pag\\w*|cuenta|cta|cci|envi\\w*|manda\\w*)\\s+(\\w+\\s+){0,3}(al|a\\s+mi|a\\s+tu|en|por|del|de)\\s+(el\\s+|mi\\s+|tu\\s+)?(bcp|interbank|bbva|scotiabank|scotia|banbif|pichincha|mibanco|bn|banco\\s+(de\\s+credito|de\\s+la\\s+nacion|continental|falabella|ripley|azteca)|caja\\s+(arequipa|huancayo|piura|cusco|trujillo|sullana|ica))"
            + "|(bcp|interbank|bbva|scotiabank|scotia|banbif|pichincha|mibanco|bn|banco\\s+(de\\s+credito|de\\s+la\\s+nacion|continental|falabella|ripley|azteca)|caja\\s+(arequipa|huancayo|piura|cusco|trujillo|sullana|ica))\\s*:?\\s*(cuenta|cta|cci|ahorros|\\d+))\\b");
    private static final Pattern FUERA = Pattern.compile(
            "\\bsin\\s+(comision|intermediari\\w*|pacta)\\b"
            + "|\\b(evitar|evitemos|evitamos|ahorrar|ahorramos|ahorrarnos|ahorremos|saltar|saltarnos|saltemos)\\s+(nos\\s+)?(la\\s+|lo\\s+de\\s+|el\\s+)?(comision|pacta|cobro|fee)\\b"
            + "|\\b(lo|la|el)\\s+de\\s+pacta\\b|\\bpag(a|as|ame|amos|ues|o)\\s+(aparte|directo|directamente)\\b"
            + "|\\b(trato|acuerdo|negocio|pago)\\s+(afuera|fuera|directo|por\\s+fuera)\\b"
            + "|\\b(coordinamos|coordinemos|tratamos|tratemos|negociamos|negociemos|arreglamos|arreglemos|cerramos|cerremos)\\s+(el\\s+trato\\s+)?(directo|directamente|aparte|afuera|fuera)\\b"
            + "|\\bdirectamente\\s+conmigo\\b");
    private static final Pattern DIRECCION = Pattern.compile(
            "\\b(av|avda|avenida|jr|jiron|calle|cl|psje|pje|pasaje|mz|manzana|lt|lote|urb|urbanizacion|aahh|asentamiento|block|blk|dpto|depa|departamento"
            + "|piso|interior|int|nro|km|carretera|condominio|residencial|edificio|edif|torre)\\.?\\s*(n[°ºo]?\\.?\\s*)?[a-z]{0,3}\\s*\\d{1,5}"
            + "|\\b(av|avda|avenida|jr|jiron|calle|psje|pasaje|urb|urbanizacion)\\.?\\s+(de\\s+(la|los|las)\\s+)?[a-z]{3,}(\\s+[a-z]{3,}){0,3}\\s*(n[°ºo]?\\.?|#|nro\\.?)?\\s*\\d{1,5}"
            + "|\\b[a-z]{3,}\\s+\\d{2,5}\\s*,?\\s*(en\\s+)?(miraflores|san\\s+isidro|surco|santiago\\s+de\\s+surco|barranco|lince|jesus\\s+maria|pueblo\\s+libre|magdalena|san\\s+miguel|la\\s+molina|san\\s+borja|surquillo|chorrillos|los\\s+olivos|comas|independencia|san\\s+martin\\s+de\\s+porres|smp|ate|santa\\s+anita|la\\s+victoria|brena|rimac|cercado|callao|bellavista|la\\s+perla|san\\s+juan\\s+de\\s+lurigancho|sjl|san\\s+juan\\s+de\\s+miraflores|sjm|villa\\s+el\\s+salvador|ves|villa\\s+maria\\s+del\\s+triunfo|vmt|el\\s+agustino|carabayllo|puente\\s+piedra|lurin|pachacamac|chaclacayo|cieneguilla|chosica|san\\s+luis|breña)\\b"
            + "|\\b(frente|enfrente|atras|detras|cerca|al\\s+lado|al\\s+costado|a\\s+espaldas|a\\s+la\\s+espalda|a\\s+(una|dos|tres|media|\\d)\\s+cuadras?)\\s+(a|al|del|de|de\\s+la|a\\s+la|de\\s+los)\\s+(parque|mercado|plaza|real\\s+plaza|mall|centro\\s+comercial|estacion|paradero|grifo|colegio|universidad|iglesia|hospital|clinica|comisaria|municipalidad|tottus|plaza\\s+vea|metro|wong|vivanda|mass|ovalo|puente|esquina|edificio|torre|condominio|estadio|teatro|hotel|kfc|bembos|starbucks|jockey|larcomar|megaplaza|mega\\s+plaza|open\\s+plaza|minka|gamarra|terminal|aeropuerto|cruce|avenida|cuadra|casa\\s+de)\\b"
            + "|\\b(nos\\s+vemos|te\\s+espero|encontremonos|quedamos|ven|vente|llega|ubicame)\\s+(en|al|a\\s+la|por)\\s+(el\\s+|la\\s+)?(parque|mercado|plaza|real\\s+plaza|mall|centro\\s+comercial|estacion|paradero|grifo|colegio|universidad|iglesia|hospital|clinica|comisaria|municipalidad|tottus|plaza\\s+vea|metro|wong|vivanda|mass|ovalo|puente|esquina|edificio|torre|condominio|estadio|teatro|hotel|kfc|bembos|starbucks|jockey|larcomar|megaplaza|mega\\s+plaza|open\\s+plaza|minka|gamarra|terminal|aeropuerto|cruce|avenida|cuadra|casa\\s+de)\\b"
            + "|\\b(esquina|cruce)\\s+(con|de)\\s+\\S+|\\b(a\\s+la\\s+altura\\s+(de|del)|al\\s+costado\\s+(de|del))\\s+\\S+"
            + "|\\b-?\\d{1,2}\\.\\d{4,}\\s*,\\s*-?\\d{1,3}\\.\\d{4,}");

    /** Revisa un texto. Devuelve el motivo si contiene un dato prohibido. */
    public Optional<String> revisar(String texto) {
        return revisar(texto, List.of(), true);
    }

    /**
     * @param texto        texto nuevo
     * @param recientes    textos recientes del mismo autor en la misma conversación (del más antiguo al más nuevo),
     *                     para detectar un número enviado en partes
     * @param conDireccion si se debe bloquear también direcciones
     */
    public Optional<String> revisar(String texto, List<String> recientes, boolean conDireccion) {
        return revisar(texto, recientes, conDireccion, List.of());
    }

    /** @param historial todos los textos del mismo autor en la conversación, sin límite de tiempo (memoria larga) */
    public Optional<String> revisar(String texto, List<String> recientes, boolean conDireccion, List<String> historial) {
        if (texto == null || texto.isBlank()) {
            return Optional.empty();
        }
        String t = normalizar(texto);
        String sinFechas = limpiarNoContacto(t);

        if (URL.matcher(t).find() || PUNTO_COM.matcher(t).find()) {
            return Optional.of(MOTIVO_ENLACE);
        }
        if (t.trim().length() <= 20 && !recientes.isEmpty()) {
            Optional<String> partes = correoEnPartes(t, recientes);
            if (partes.isPresent()) return partes;
        }
        if (PIEZA_CORREO.matcher(t).matches()) {
            return Optional.of(MOTIVO_CORREO_EN_PARTES);
        }
        if (CORREO.matcher(t).find()) {
            return Optional.of(MOTIVO_CORREO);
        }
        if (PAGO.matcher(t).find() || PAGO.matcher(numerosComoLetras(t)).find()) {
            return Optional.of(MOTIVO_PAGO);
        }
        if (FUERA.matcher(t).find()) {
            return Optional.of(MOTIVO_FUERA);
        }
        if (contieneRed(t)) {
            return Optional.of(MOTIVO_RED);
        }
        if (ARROBA_USUARIO.matcher(t).find()) {
            return Optional.of(MOTIVO_RED);
        }
        if (PREFIJO.matcher(sinFechas).find() || maxDigitos(sinFechas) >= 7 || pareceCelular(sinFechas) || celularSalpicado(t)) {
            return Optional.of(MOTIVO_TELEFONO);
        }
        if (!recientes.isEmpty() && !digitos(t).isEmpty()) {
            List<String> previos = recientes.subList(Math.max(0, recientes.size() - 6), recientes.size());
            StringBuilder todo = new StringBuilder();
            for (String r : previos) todo.append(normalizar(r)).append(" msj ");
            if (celularSalpicado(todo.append(t).toString())) return Optional.of(MOTIVO_TELEFONO);
        }
        if (esParteDeNumero(sinFechas) && !recientes.isEmpty()) {
            int partes = numeroEnPartes(sinFechas, recientes);
            if (partes == 2) return Optional.of(MOTIVO_TELEFONO);
            if (partes == 1) return Optional.of(MOTIVO_NUMERO_EN_PARTES);
        }
        if (!historial.isEmpty() && esParteDeNumero(sinFechas) && numeroEnHistorial(sinFechas, historial)) {
            return Optional.of(MOTIVO_NUMERO_EN_PARTES);
        }
        if (conDireccion && DIRECCION.matcher(sinFechas).find()) {
            return Optional.of(MOTIVO_DIRECCION);
        }
        return Optional.empty();
    }

    /**
     * Detecta un teléfono enviado en varios mensajes, aunque haya mensajes de relleno en medio.
     * Junta solo los mensajes que son casi solo números y revisa si forman un celular (9 dígitos que empiezan
     * con 9, o con +51 delante) o un número de 7 dígitos o más enviado en mensajes seguidos.
     */
    private int numeroEnPartes(String actual, List<String> recientes) {
        List<String> partes = new java.util.ArrayList<>();
        StringBuilder seguidos = new StringBuilder();
        for (String r : recientes) {
            String rn = limpiarNoContacto(normalizar(r));
            if (esParteDeNumero(rn)) {
                String d = digitos(rn);
                partes.add(d);
                seguidos.append(d);
            } else {
                seguidos.setLength(0);
            }
        }
        String dActual = digitos(actual);
        if (seguidos.length() + dActual.length() >= 7) {
            return 2;
        }
        partes.add(dActual);
        StringBuilder junto = new StringBuilder();
        boolean leve = false;
        for (int i = partes.size() - 1; i >= 0; i--) {
            junto.insert(0, partes.get(i));
            String j = junto.toString();
            // Un celular empieza con 9: cortar apenas se ven 5 dígitos armándose en partes cortas.
            if (j.length() >= 5 && j.charAt(0) == '9' && partesCortas(partes, i)) return 2;
            if (j.length() >= 3 && j.charAt(0) == '9' && partesCortas(partes, i)) leve = true;
            if (j.length() >= 9) {
                String ultimos = j.substring(j.length() - 9);
                if (ultimos.charAt(0) == '9') return 2;
                if (j.length() >= 11 && j.substring(j.length() - 11).startsWith("519")) return 2;
            }
            if (j.length() > 13) break;
        }
        return leve ? 1 : 0;
    }

    private static boolean partesCortas(List<String> partes, int desde) {
        for (int k = desde; k < partes.size(); k++) {
            if (partes.get(k).length() > 3) return false;
        }
        return partes.size() - desde >= 2;
    }

    static String normalizar(String texto) {
        String t = texto.toLowerCase();
        StringBuilder sb = new StringBuilder();
        t.codePoints().forEach(cp -> {
            if (cp >= 0x2460 && cp <= 0x2468) { sb.append((char) ('1' + cp - 0x2460)); return; }
            if (cp >= 0x2776 && cp <= 0x277E) { sb.append((char) ('1' + cp - 0x2776)); return; }
            if (cp >= 0x1D7CE && cp <= 0x1D7FF) { sb.append((char) ('0' + (cp - 0x1D7CE) % 10)); return; }
            if (cp >= 0xFF10 && cp <= 0xFF19) { sb.append((char) ('0' + cp - 0xFF10)); return; }
            if (cp == 0x20E3 || cp == 0xFE0F || cp == 0x200B || cp == 0x200C || cp == 0x200D) { return; }
            if (cp == 0x1F51F) { sb.append("10"); return; }
            sb.appendCodePoint(cp);
        });
        t = Normalizer.normalize(sb.toString(), Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
        return t;
    }

    private String limpiarNoContacto(String t) {
        String r = FECHA.matcher(t).replaceAll(" ");
        r = HORA.matcher(r).replaceAll(" ");
        r = MONTO.matcher(r).replaceAll(" ");
        return r;
    }

    private boolean contieneRed(String t) {
        if (SOCIAL_INTENCION.matcher(t).find()) return true;
        if (REDES_CORTAS.matcher(t).find() || FRASE_CONTACTO.matcher(t).find()) {
            return true;
        }
        String soloLetras = t
                .replace('0', 'o').replace('1', 'i').replace('3', 'e').replace('4', 'a')
                .replace('5', 's').replace('7', 't').replace('@', 'a').replace('$', 's')
                .replaceAll("[^a-z]", "");
        for (String red : REDES_LARGAS) {
            if (soloLetras.contains(red)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Convierte el texto en una secuencia donde los números que parecen partes de un teléfono quedan juntos.
     * Une grupos separados por símbolos (-, ., /, paréntesis) o grupos cortos separados por espacios
     * ("987 654 321", "9 8 7"), y números escritos en palabras. "|" marca un corte.
     */
    private static final Pattern PALABRA = Pattern.compile("[a-z0-9]+");
    private static final Pattern SOLO_PARECIDAS = Pattern.compile("[0-9oqilzeahsgtb]+");
    private static final String LETRAS = "oqilzeahsgtb";
    private static final String NUMEROS_PARECIDOS = "091123445678";

    /** Palabras que mezclan números con letras que parecen números (9BESI90I7) se leen como números. */
    private static String leerLetrasComoNumeros(String t) {
        Matcher m = PALABRA.matcher(t);
        StringBuilder sb = new StringBuilder();
        while (m.find()) {
            String w = m.group();
            String r = w;
            if (w.chars().anyMatch(Character::isDigit) && SOLO_PARECIDAS.matcher(w).matches()) {
                StringBuilder d = new StringBuilder();
                for (char c : w.toCharArray()) {
                    int k = LETRAS.indexOf(c);
                    d.append(k >= 0 ? NUMEROS_PARECIDOS.charAt(k) : c);
                }
                r = d.toString();
            }
            m.appendReplacement(sb, Matcher.quoteReplacement(r));
        }
        m.appendTail(sb);
        return sb.toString();
    }

    private static final Map<String, Integer> CENTENAS = Map.of("cien", 100, "ciento", 100, "doscientos", 200, "trescientos", 300,
            "cuatrocientos", 400, "quinientos", 500, "seiscientos", 600, "setecientos", 700, "ochocientos", 800, "novecientos", 900);
    private static final Map<String, Integer> DECENAS = Map.of("treinta", 30, "cuarenta", 40, "cincuenta", 50, "sesenta", 60,
            "setenta", 70, "ochenta", 80, "noventa", 90);
    private static final Map<String, Integer> ESPECIALES = Map.ofEntries(Map.entry("diez", 10), Map.entry("once", 11),
            Map.entry("doce", 12), Map.entry("trece", 13), Map.entry("catorce", 14), Map.entry("quince", 15), Map.entry("dieciseis", 16),
            Map.entry("diecisiete", 17), Map.entry("dieciocho", 18), Map.entry("diecinueve", 19), Map.entry("veinte", 20),
            Map.entry("veintiun", 21), Map.entry("veintiuno", 21), Map.entry("veintidos", 22), Map.entry("veintitres", 23),
            Map.entry("veinticuatro", 24), Map.entry("veinticinco", 25), Map.entry("veintiseis", 26), Map.entry("veintisiete", 27),
            Map.entry("veintiocho", 28), Map.entry("veintinueve", 29));
    private static final Map<String, Integer> UNIDADES = Map.ofEntries(Map.entry("un", 1), Map.entry("uno", 1),
            Map.entry("una", 1), Map.entry("dos", 2), Map.entry("tres", 3), Map.entry("cuatro", 4), Map.entry("cinco", 5),
            Map.entry("seis", 6), Map.entry("siete", 7), Map.entry("ocho", 8), Map.entry("nueve", 9));

    private static String alternativas(Map<String, Integer> m) {
        return m.keySet().stream().sorted((a, b) -> b.length() - a.length()).collect(java.util.stream.Collectors.joining("|"));
    }

    private static final Pattern HABLADO = Pattern.compile("\\b(?:(" + alternativas(CENTENAS) + ")(?:\\s+(?:(" + alternativas(DECENAS)
            + ")(?:\\s+y\\s+(" + alternativas(UNIDADES) + "))?|(" + alternativas(ESPECIALES) + ")|(" + alternativas(UNIDADES) + ")))?|("
            + alternativas(DECENAS) + ")(?:\\s+y\\s+(" + alternativas(UNIDADES) + "))?|(" + alternativas(ESPECIALES) + "))\\b");

    /** Números dichos como se hablan (noventa y ocho, quinientos diecinueve) pasan a cifras. */
    private static String convertirHablados(String t) {
        Matcher m = HABLADO.matcher(t);
        StringBuilder sb = new StringBuilder();
        while (m.find()) {
            int n = valor(CENTENAS, m.group(1)) + valor(DECENAS, m.group(2)) + valor(UNIDADES, m.group(3)) + valor(ESPECIALES, m.group(4))
                    + valor(UNIDADES, m.group(5)) + valor(DECENAS, m.group(6)) + valor(UNIDADES, m.group(7)) + valor(ESPECIALES, m.group(8));
            m.appendReplacement(sb, String.valueOf(n));
        }
        m.appendTail(sb);
        return sb.toString();
    }

    private static int valor(Map<String, Integer> m, String k) {
        return k == null ? 0 : m.getOrDefault(k, 0);
    }

    private static final Pattern PEGADOS = Pattern.compile("\\b(?:cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve){3,}\\b");
    private static final Pattern PALABRA_NUMERO = Pattern.compile("cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve");

    private static String separarPegados(String t) {
        Matcher m = PEGADOS.matcher(t);
        StringBuilder sb = new StringBuilder();
        while (m.find()) {
            m.appendReplacement(sb, Matcher.quoteReplacement(PALABRA_NUMERO.matcher(m.group()).replaceAll("$0 ")));
        }
        m.appendTail(sb);
        return sb.toString();
    }

    private static String numerosComoLetras(String t) {
        Matcher m = PALABRA.matcher(t);
        StringBuilder sb = new StringBuilder();
        while (m.find()) {
            String w = m.group();
            boolean mezcla = w.chars().anyMatch(Character::isLetter) && w.chars().anyMatch(Character::isDigit);
            String r = mezcla ? w.replace('0', 'o').replace('1', 'i').replace('3', 'e').replace('4', 'a').replace('5', 's').replace('7', 't') : w;
            m.appendReplacement(sb, Matcher.quoteReplacement(r));
        }
        m.appendTail(sb);
        return sb.toString();
    }

    private static String secuencia(String t) {
        t = convertirHablados(separarPegados(leerLetrasComoNumeros(t)));
        StringBuilder out = new StringBuilder();
        Matcher m = TOKEN.matcher(t);
        int grupoAnterior = 0;
        boolean sepSoloEspacio = false;
        boolean haySep = false;
        while (m.find()) {
            String tok = m.group();
            String digitos = null;
            if (Character.isDigit(tok.charAt(0))) {
                digitos = tok;
            } else if (Character.isLetter(tok.charAt(0))) {
                String n = NUMEROS.get(tok);
                if (n != null) {
                    digitos = n;
                } else if (tok.matches("[oils]") && grupoAnterior > 0) {
                    digitos = switch (tok) { case "o" -> "0"; case "s" -> "5"; default -> "1"; };
                } else if ((tok.equals("y") || tok.equals("e") || tok.equals("mil")) && grupoAnterior > 0) {
                    haySep = true;
                    sepSoloEspacio = false;
                    continue;
                } else {
                    out.append('|');
                    grupoAnterior = 0;
                    haySep = false;
                    continue;
                }
            } else {
                if (tok.length() > 6) {
                    out.append('|');
                    grupoAnterior = 0;
                    haySep = false;
                } else {
                    sepSoloEspacio = tok.isBlank();
                    haySep = true;
                }
                continue;
            }
            if (grupoAnterior > 0 && haySep && sepSoloEspacio && (grupoAnterior > 3 || digitos.length() > 3)) {
                out.append('|');
                grupoAnterior = 0;
            }
            out.append(digitos);
            grupoAnterior = digitos.length();
            haySep = false;
        }
        return out.toString();
    }

    /**
     * Celular salpicado en una frase: 3 o más números cortos separados por palabras
     * (98 soles 3 días 519 minutos...) que juntos forman 9 dígitos que empiezan con 9.
     */
    private static boolean celularSalpicado(String t) {
        String sinFechas = FECHA.matcher(t).replaceAll(" ");
        sinFechas = HORA.matcher(sinFechas).replaceAll(" ");
        List<String> g = new java.util.ArrayList<>();
        for (String p : secuencia(sinFechas).split("[|]")) if (!p.isEmpty()) g.add(p);
        for (int i = 0; i < g.size(); i++) {
            if (g.get(i).charAt(0) != '9' || g.get(i).length() > 3) continue;
            StringBuilder junto = new StringBuilder();
            for (int j = i; j < g.size() && g.get(j).length() <= 3; j++) {
                junto.append(g.get(j));
                if (junto.length() >= 9 && j - i >= 2) return true;
            }
        }
        return false;
    }

    /** 5 dígitos o más seguidos que empiezan con 9: el comienzo de un celular. */
    private static boolean pareceCelular(String t) {
        for (String parte : secuencia(t).split("[|]")) {
            if (parte.length() >= 5 && parte.charAt(0) == '9') return true;
        }
        return false;
    }

    private static int maxDigitos(String t) {
        int max = 0;
        for (String parte : secuencia(t).split("[|]")) {
            max = Math.max(max, parte.length());
        }
        return max;
    }

    private static String digitos(String t) {
        return secuencia(t).replaceAll("[^0-9]", "");
    }

    /** Correo o enlace escrito en pedazos, un mensaje por parte (saul, @, gm, .com). */
    private Optional<String> correoEnPartes(String t, List<String> recientes) {
        List<String> piezas = new java.util.ArrayList<>();
        for (int i = recientes.size() - 1; i >= 0 && piezas.size() < 6; i--) {
            String r = normalizar(recientes.get(i)).trim();
            if (r.length() > 20) break;
            piezas.add(0, r);
        }
        piezas.add(t.trim());
        if (piezas.stream().noneMatch(p -> TIENE_PIEZA.matcher(p).find())) return Optional.empty();
        for (int k = 0; k < piezas.size() - 1; k++) {
            List<String> sub = piezas.subList(k, piezas.size());
            String junto = String.join("", sub);
            if (CORREO.matcher(junto).find()) return Optional.of(MOTIVO_CORREO);
            if (URL.matcher(junto).find() || PUNTO_COM.matcher(String.join(" ", sub)).find()) return Optional.of(MOTIVO_ENLACE);
        }
        return Optional.empty();
    }

    /** Mensaje que es solo una parte de un número (aunque sea un solo dígito). */
    /**
     * Memoria larga: pedazos de número sueltos de toda la conversación, sin límite de tiempo. Si con el actual
     * completan 9 cifras que empiezan con 9, el mensaje se frena (no sale ni cuenta como oportunidad).
     */
    private boolean numeroEnHistorial(String actual, List<String> historial) {
        List<String> partes = new java.util.ArrayList<>();
        for (String r : historial) {
            String rn = limpiarNoContacto(normalizar(r));
            if (esParteDeNumero(rn)) partes.add(digitos(rn));
        }
        partes.add(digitos(actual));
        StringBuilder junto = new StringBuilder();
        int n = 0;
        for (int i = partes.size() - 1; i >= 0; i--) {
            if (partes.get(i).length() > 4) break;
            junto.insert(0, partes.get(i));
            n++;
            if (junto.length() >= 9) return n >= 3 && junto.charAt(junto.length() - 9) == '9';
        }
        return false;
    }

    private static boolean esParteDeNumero(String t) {
        String d = digitos(t);
        if (d.isEmpty()) return false;
        String letras = convertirHablados(t).replaceAll("\\by\\b", "").replaceAll("[^a-z]", "");
        for (String w : NUMEROS.keySet()) letras = letras.replace(w, "");
        return letras.length() <= 3;
    }


    public static final String OCULTO = "(oculto por Pacta)";

    /** enviar: pasa tal cual; ocultar: sale con los datos tapados; frenar: no sale ni cuenta; bloquear: no sale y cuenta. */
    public record Analisis(String accion, String motivo, String texto) {
        public boolean cuenta() {
            return "ocultar".equals(accion) || "bloquear".equals(accion);
        }
    }

    /** Decide qué pasa con un mensaje: se envía, se envía con datos ocultos, se frena o se bloquea. */
    public Analisis analizar(String texto, List<String> recientes, boolean conDireccion) {
        return analizar(texto, recientes, conDireccion, List.of());
    }

    public Analisis analizar(String texto, List<String> recientes, boolean conDireccion, List<String> historial) {
        Optional<String> m = revisar(texto, recientes, conDireccion, historial);
        if (m.isEmpty()) return new Analisis("enviar", null, texto);
        String motivo = m.get();
        if (esLeve(motivo)) return new Analisis("frenar", motivo, texto);
        String t = normalizar(texto);
        boolean dato = MOTIVO_TELEFONO.equals(motivo) || MOTIVO_CORREO.equals(motivo) || MOTIVO_ENLACE.equals(motivo) || MOTIVO_RED.equals(motivo);
        if (dato && !hayIntencion(t, conDireccion)) {
            List<int[]> ts = tramos(base(texto));
            if (!ts.isEmpty()) {
                StringBuilder out = new StringBuilder(texto);
                for (int k = ts.size() - 1; k >= 0; k--) out.replace(ts.get(k)[0], ts.get(k)[1], OCULTO);
                String oculto = out.toString();
                if (revisar(oculto.replace(OCULTO, " "), List.of(), conDireccion).isEmpty()) {
                    return new Analisis("ocultar", motivo, oculto);
                }
            }
        }
        return new Analisis("bloquear", motivo, texto);
    }

    /** Misma longitud que el original: minúsculas y sin tildes, letra por letra. */
    private static String base(String t) {
        StringBuilder sb = new StringBuilder();
        t.codePoints().forEach(cp -> {
            String ch = new String(Character.toChars(cp));
            String b = Normalizer.normalize(ch.toLowerCase(), Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
            sb.append(b.length() == ch.length() ? b : ch);
        });
        return sb.toString();
    }

    private static final java.util.Set<String> CONECTORES = java.util.Set.of("y", "mil", "un", "una");
    private static final Pattern TOKEN_TRAMO = Pattern.compile("[a-z0-9]+|[^a-z0-9]+");
    private static final Pattern ALFANUM = Pattern.compile("[a-z0-9]");

    private static boolean esPalabraNumero(String t) {
        if (t.chars().anyMatch(Character::isDigit)) return SOLO_PARECIDAS.matcher(t).matches();
        return NUMEROS.containsKey(t) || CENTENAS.containsKey(t) || DECENAS.containsKey(t) || ESPECIALES.containsKey(t)
                || UNIDADES.containsKey(t) || CONECTORES.contains(t) || PEGADOS.matcher(t).matches();
    }

    /** Tramos de números (en cifras, palabras o letras que parecen números) que forman un teléfono o una cuenta. */
    private List<int[]> tramosNumericos(String b) {
        List<int[]> toks = new java.util.ArrayList<>();
        List<String> txt = new java.util.ArrayList<>();
        Matcher m = TOKEN_TRAMO.matcher(b);
        while (m.find()) { toks.add(new int[] { m.start(), m.end() }); txt.add(m.group()); }
        List<int[]> out = new java.util.ArrayList<>();
        int i = 0;
        while (i < toks.size()) {
            String ti = txt.get(i);
            if (!ALFANUM.matcher(ti).find() || !esPalabraNumero(ti) || CONECTORES.contains(ti)) { i++; continue; }
            int j = i, fin = i;
            while (j + 1 < toks.size()) {
                String sep = txt.get(j + 1);
                if (ALFANUM.matcher(sep).find()) {
                    if (esPalabraNumero(sep)) { j++; if (!CONECTORES.contains(sep)) fin = j; continue; }
                    break;
                }
                if (sep.length() > 3 || sep.contains("\n")) break;
                if (j + 2 < toks.size() && esPalabraNumero(txt.get(j + 2))) { j += 2; if (!CONECTORES.contains(txt.get(j))) fin = j; continue; }
                break;
            }
            String tramo = b.substring(toks.get(i)[0], toks.get(fin)[1]);
            String limpio = limpiarNoContacto(tramo);
            if (maxDigitos(limpio) >= 7 || pareceCelular(limpio) || digitos(limpio).length() >= 9) {
                out.add(new int[] { toks.get(i)[0], toks.get(fin)[1] });
            }
            i = fin + 1;
        }
        return out;
    }

    private List<int[]> tramos(String b) {
        List<int[]> out = new java.util.ArrayList<>();
        for (Pattern p : List.of(CORREO, URL, PUNTO_COM, ARROBA_USUARIO)) {
            Matcher m = p.matcher(b);
            while (m.find()) {
                int k = 0;
                while (k < m.group().length() && Character.isWhitespace(m.group().charAt(k))) k++;
                out.add(new int[] { m.start() + k, m.end() });
            }
        }
        out.addAll(tramosNumericos(b));
        out.sort((x, y) -> x[0] - y[0]);
        List<int[]> unidos = new java.util.ArrayList<>();
        for (int[] t : out) {
            int[] u = unidos.isEmpty() ? null : unidos.get(unidos.size() - 1);
            if (u != null && t[0] <= u[1]) u[1] = Math.max(u[1], t[1]); else unidos.add(new int[] { t[0], t[1] });
        }
        return unidos;
    }

    /** Hay intención de salir de Pacta, más allá de un dato suelto. */
    private boolean hayIntencion(String t, boolean conDireccion) {
        return FRASE_CONTACTO.matcher(t).find() || SOCIAL_INTENCION.matcher(t).find() || REDES_CORTAS.matcher(t).find()
                || FUERA.matcher(t).find() || PAGO.matcher(t).find() || PAGO.matcher(numerosComoLetras(t)).find()
                || (conDireccion && DIRECCION.matcher(limpiarNoContacto(t)).find())
                || contieneRed(t.replaceAll("@\\s*[a-z0-9._]{3,}", " "));
    }
}
