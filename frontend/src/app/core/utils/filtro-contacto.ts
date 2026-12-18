/**
 * Versión en el navegador del filtro de datos de contacto del servidor.
 * Solo sirve para avisar mientras se escribe: el servidor siempre vuelve a revisar.
 */

const NUMEROS: Record<string, string> = {
  cero: '0', zero: '0', uno: '1', una: '1', one: '1', dos: '2', two: '2', tres: '3', three: '3',
  cuatro: '4', four: '4', cinco: '5', five: '5', seis: '6', six: '6', siete: '7', seven: '7',
  ocho: '8', eight: '8', nueve: '9', nine: '9', diez: '10', ten: '10'
};

const FECHA = /\b\d{1,2}\s*[/.-]\s*\d{1,2}\s*[/.-]\s*\d{2,4}\b/g;
const HORA = /\b\d{1,2}\s*:\s*\d{2}\b/g;
const MONTO = /(s\/|s\/\.|soles|\$|usd|pen)\s*\d[\d.,\s]*|\d[\d.,]*\s*(soles|lucas|dolares|usd)/g;
const TOKEN = /\p{L}+|\d+|[^\p{L}\d]+/gu;
const PREFIJO = /\+\s*5\s*1|\(\s*0?1\s*\)|\b9\d{4}\s+\d{4}\b|\b9\d{3}\s+\d{5}\b/;

const URL = new RegExp(
  '(https?\\s*:\\s*/\\s*/|www\\s*\\.|\\b[a-z0-9-]{2,}\\s*\\.\\s*(com|pe|net|org|io|me|co|app|link|ly|gl|gle|site|online|store|shop|info|xyz|tv|la|es|us|ai|dev|page|bio|to|cc)\\b'
  + '|\\bwww\\s+[a-z0-9]{3,}\\s+(com|pe|net|org)\\b|wa\\s*\\.\\s*me|t\\s*\\.\\s*me|bit\\s*\\.\\s*ly|linktr|maps\\s*\\.|goo\\s*\\.\\s*gl)');
const PUNTO_COM = /\b(punto|dot|pto)\s*(com|pe|net|org|io|me|co|app)\b|\(\s*\.\s*\)|\[\s*\.\s*\]/;
const CORREO = /[a-z0-9._%+-]+\s*(@|\(at\)|\[at\]|\barroba\b|\bat\b)\s*[a-z0-9.-]+\s*(\.|\bpunto\b|\bdot\b)\s*[a-z]{2,}/;
const ARROBA_USUARIO = /(^|\s)@\s*[a-z0-9._]{3,}|\barroba\s+[a-z0-9._]{3,}/;

const REDES_LARGAS = [
  'whatsapp', 'whatsap', 'watsap', 'wasap', 'wassap', 'guasap', 'wazap', 'whats', 'wasa', 'wassa', 'wasza', 'uatsap', 'uasap', 'wtsp', 'wsap', 'wapp', 'wats',
  'telegram', 'messenger', 'discord', 'skype', 'gmail', 'hotmail', 'outlook', 'yahoo', 'icloud', 'signal'];
/** Redes que se pueden nombrar por trabajo (post para Instagram); solo bloquean con intención de contacto. */
const SOCIALES = '(instagram|insta|ig|facebook|face|feis|fbk|fb|tiktok|tik\\s*tok|linkedin|twitter|tuiter|threads|snapchat|youtube|pinterest|x)';
const SOCIAL_INTENCION = new RegExp(
  '\\b(mi|tu|su|nuestro|nuestra)\\s+(cuenta\\s+de\\s+|perfil\\s+de\\s+|usuario\\s+de\\s+)?' + SOCIALES + '\\b'
  + '|\\b(en|por|al)\\s+(mi|tu)\\s+' + SOCIALES + '\\b'
  + '|\\b(busca|sigue|agrega|escribe|habla|manda|ubica|encuentra|contacta|stalkea|siga|agregue|escriba|hable)(me|nos)\\s+(\\w+\\s+){0,2}(en|por|al)\\s+(el\\s+|la\\s+)?' + SOCIALES + '\\b'
  + '|\\b' + SOCIALES + '\\s*:\\s*\\S+'
  + '|\\b(te\\s+)?sig(o|ueme|amonos)\\s+en\\b');
const REDES_CORTAS = /\b(kontactame|kontacto|guasa|guasapp?|wsp|wpp|wa|tg|correo|email|e-mail|mail|telf|tlf|llamame|escribeme|escribime|agregame|contactame|whatsapeame|marcame)\b/;
const FRASE_CONTACTO = new RegExp(
  '\\b(mi|tu|su|al|te paso|pasame|pasa|dame|manda|mandame|envia|enviame)\\s+(numero|nro|celular|celu|cel|telefono|tele|fono|movil|wsp|whatsapp|correo|email|insta|ig|usuario|user|perfil|arroba|contacto)\\b'
  + '|\\b(red|app|aplicacion)(\\s+social)?\\s+(del|de\\s+la|de\\s+los|de)\\s+(pajar\\w*|camar\\w*|corazon\\w*|foto\\w*|mensaj\\w*|chat\\w*|video\\w*|telefon\\w*|verde|azul|celeste)'
  + '|\\b(app|aplicacion|red)\\s+(verde|azul|celeste|de\\s+mensajes)\\b'
  + '|\\bbusca(me|nos)?\\s+(mi\\s+nombre|como|en)\\b|\\b(sigueme|agregame|escribeme|hablame|ubicame)\\s+(en|al|por|como)\\b'
  + '|\\b(audio|nota\\s+de\\s+voz|videollamada|llamada)\\s+(por|al|en)\\b|\\ben\\s+google\\b|\\bpor\\s+(chat\\s+|mensaje\\s+)?(dm|md|inbox|priv|privado|interno)\\b|\\b(hablemos|sigamos|seguimos|conversemos|escribeme)\\s+(por|al|en)\\s+(chat\\s+)?privad\\w*'
  + '|\\b(hablemos|conversemos|sigamos|seguimos|coordinemos|coordinamos|hablamos|conversamos)\\s+(por|x|en|fuera|afuera)\\b'
  + '|\\b(por|x)\\s+(fuera|afuera|privado|interno|otro\\s+lado|otra\\s+app|otro\\s+medio)\\b|\\bfuera\\s+de\\s+(pacta|la\\s+(app|pagina|plataforma))\\b');
const PAGO = new RegExp(
  '\\b(depositame|depositarte|deposito\\s+a\\s+tu|transfiereme|transferirte|te\\s+transfiero|te\\s+deposito|yape|yapeo|yapear|yapeame|plin|plinear|tunki|lukita|agora|bim|paypal|western(\\s*union)?|moneygram|binance|cripto|usdt'
  + '|cuenta\\s+(bancaria|de\\s+ahorros|corriente|interbancaria)|cci|nro\\s+de\\s+cuenta|numero\\s+de\\s+cuenta'
  + '|transferencia\\s+directa|deposito\\s+directo|pago\\s+directo|te\\s+pago\\s+(directo|aparte|por\\s+fuera)'
  + '|(pag\\w*|cobr\\w*|doy|das|dar|recibo|acepto)\\s+(\\w+\\s+)?(en\\s+)?(efectivo|cash)'
  + '|(deposit\\w*|transfi\\w*|abon\\w*|yape\\w*|plin\\w*|pag\\w*|cuenta|cta|cci|envi\\w*|manda\\w*)\\s+(\\w+\\s+){0,3}(al|a\\s+mi|a\\s+tu|en|por|del|de)\\s+(el\\s+|mi\\s+|tu\\s+)?(bcp|interbank|bbva|scotiabank|scotia|banbif|pichincha|mibanco|bn|banco\\s+(de\\s+credito|de\\s+la\\s+nacion|continental|falabella|ripley|azteca)|caja\\s+(arequipa|huancayo|piura|cusco|trujillo|sullana|ica))'
  + '|(bcp|interbank|bbva|scotiabank|scotia|banbif|pichincha|mibanco|bn|banco\\s+(de\\s+credito|de\\s+la\\s+nacion|continental|falabella|ripley|azteca)|caja\\s+(arequipa|huancayo|piura|cusco|trujillo|sullana|ica))\\s*:?\\s*(cuenta|cta|cci|ahorros|\\d+))\\b');
const FUERA = new RegExp(
  '\\bsin\\s+(comision|intermediari\\w*|pacta)\\b'
  + '|\\b(evitar|evitemos|evitamos|ahorrar|ahorramos|ahorrarnos|ahorremos|saltar|saltarnos|saltemos)\\s+(nos\\s+)?(la\\s+|lo\\s+de\\s+|el\\s+)?(comision|pacta|cobro|fee)\\b'
  + '|\\b(lo|la|el)\\s+de\\s+pacta\\b|\\bpag(a|as|ame|amos|ues|o)\\s+(aparte|directo|directamente)\\b'
  + '|\\b(trato|acuerdo|negocio|pago)\\s+(afuera|fuera|directo|por\\s+fuera)\\b'
  + '|\\b(coordinamos|coordinemos|tratamos|tratemos|negociamos|negociemos|arreglamos|arreglemos|cerramos|cerremos)\\s+(el\\s+trato\\s+)?(directo|directamente|aparte|afuera|fuera)\\b'
  + '|\\bdirectamente\\s+conmigo\\b');
const DIRECCION = new RegExp(
  '\\b(av|avda|avenida|jr|jiron|calle|cl|psje|pje|pasaje|mz|manzana|lt|lote|urb|urbanizacion|aahh|asentamiento|block|blk|dpto|depa|departamento'
  + '|piso|interior|int|nro|km|carretera|condominio|residencial|edificio|edif|torre)\\.?\\s*(n[°ºo]?\\.?\\s*)?[a-z]{0,3}\\s*\\d{1,5}'
  + '|\\b(av|avda|avenida|jr|jiron|calle|psje|pasaje|urb|urbanizacion)\\.?\\s+(de\\s+(la|los|las)\\s+)?[a-z]{3,}(\\s+[a-z]{3,}){0,3}\\s*(n[°ºo]?\\.?|#|nro\\.?)?\\s*\\d{1,5}'
  + '|\\b[a-z]{3,}\\s+\\d{2,5}\\s*,?\\s*(en\\s+)?(miraflores|san\\s+isidro|surco|santiago\\s+de\\s+surco|barranco|lince|jesus\\s+maria|pueblo\\s+libre|magdalena|san\\s+miguel|la\\s+molina|san\\s+borja|surquillo|chorrillos|los\\s+olivos|comas|independencia|san\\s+martin\\s+de\\s+porres|smp|ate|santa\\s+anita|la\\s+victoria|brena|rimac|cercado|callao|bellavista|la\\s+perla|san\\s+juan\\s+de\\s+lurigancho|sjl|san\\s+juan\\s+de\\s+miraflores|sjm|villa\\s+el\\s+salvador|ves|villa\\s+maria\\s+del\\s+triunfo|vmt|el\\s+agustino|carabayllo|puente\\s+piedra|lurin|pachacamac|chaclacayo|cieneguilla|chosica|san\\s+luis|breña)\\b'
  + '|\\b(frente|enfrente|atras|detras|cerca|al\\s+lado|al\\s+costado|a\\s+espaldas|a\\s+la\\s+espalda|a\\s+(una|dos|tres|media|\\d)\\s+cuadras?)\\s+(a|al|del|de|de\\s+la|a\\s+la|de\\s+los)\\s+(parque|mercado|plaza|real\\s+plaza|mall|centro\\s+comercial|estacion|paradero|grifo|colegio|universidad|iglesia|hospital|clinica|comisaria|municipalidad|tottus|plaza\\s+vea|metro|wong|vivanda|mass|ovalo|puente|esquina|edificio|torre|condominio|estadio|teatro|hotel|kfc|bembos|starbucks|jockey|larcomar|megaplaza|mega\\s+plaza|open\\s+plaza|minka|gamarra|terminal|aeropuerto|cruce|avenida|cuadra|casa\\s+de)\\b'
  + '|\\b(nos\\s+vemos|te\\s+espero|encontremonos|quedamos|ven|vente|llega|ubicame)\\s+(en|al|a\\s+la|por)\\s+(el\\s+|la\\s+)?(parque|mercado|plaza|real\\s+plaza|mall|centro\\s+comercial|estacion|paradero|grifo|colegio|universidad|iglesia|hospital|clinica|comisaria|municipalidad|tottus|plaza\\s+vea|metro|wong|vivanda|mass|ovalo|puente|esquina|edificio|torre|condominio|estadio|teatro|hotel|kfc|bembos|starbucks|jockey|larcomar|megaplaza|mega\\s+plaza|open\\s+plaza|minka|gamarra|terminal|aeropuerto|cruce|avenida|cuadra|casa\\s+de)\\b'
  + '|\\b(esquina|cruce)\\s+(con|de)\\s+\\S+|\\b(a\\s+la\\s+altura\\s+(de|del)|al\\s+costado\\s+(de|del))\\s+\\S+'
  + '|\\b-?\\d{1,2}\\.\\d{4,}\\s*,\\s*-?\\d{1,3}\\.\\d{4,}');

export const MOTIVOS_CONTACTO = {
  telefono: 'un número de teléfono',
  enlace: 'un enlace',
  correo: 'un correo',
  red: 'un dato de contacto o una red social',
  pago: 'un medio de pago fuera de Pacta',
  direccion: 'una dirección',
  enPartes: 'parte de un número de teléfono',
  correoEnPartes: 'parte de un correo o enlace',
  fuera: 'un trato fuera de Pacta'
};

/** Motivos que frenan el mensaje sin contar como oportunidad. */
export const MOTIVOS_LEVES = ['parte de un número de teléfono', 'parte de un correo o enlace'];

function normalizar(texto: string): string {
  let sb = '';
  for (const ch of texto.toLowerCase()) {
    const cp = ch.codePointAt(0)!;
    if (cp >= 0x2460 && cp <= 0x2468) { sb += String.fromCharCode(49 + cp - 0x2460); continue; }
    if (cp >= 0x2776 && cp <= 0x277e) { sb += String.fromCharCode(49 + cp - 0x2776); continue; }
    if (cp >= 0x1d7ce && cp <= 0x1d7ff) { sb += String.fromCharCode(48 + (cp - 0x1d7ce) % 10); continue; }
    if (cp >= 0xff10 && cp <= 0xff19) { sb += String.fromCharCode(48 + cp - 0xff10); continue; }
    if ([0x20e3, 0xfe0f, 0x200b, 0x200c, 0x200d].includes(cp)) continue;
    if (cp === 0x1f51f) { sb += '10'; continue; }
    sb += ch;
  }
  return sb.normalize('NFD').replace(/\p{M}+/gu, '');
}

function limpiarNoContacto(t: string): string {
  return t.replace(FECHA, ' ').replace(HORA, ' ').replace(MONTO, ' ');
}

function numerosComoLetras(t: string): string {
  return t.replace(/[a-z0-9]+/g, w => /[a-z]/.test(w) && /\d/.test(w)
    ? w.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't') : w);
}

function contieneRed(t: string): boolean {
  if (REDES_CORTAS.test(t) || FRASE_CONTACTO.test(t) || SOCIAL_INTENCION.test(t)) return true;
  const soloLetras = t
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a')
    .replace(/5/g, 's').replace(/7/g, 't').replace(/@/g, 'a').replace(/\$/g, 's')
    .replace(/[^a-z]/g, '');
  return REDES_LARGAS.some(r => soloLetras.includes(r));
}

const LETRA_NUMERO: Record<string, string> = { o: '0', q: '9', i: '1', l: '1', z: '2', e: '3', a: '4', h: '4', s: '5', g: '6', t: '7', b: '8' };

/** Palabras que mezclan números con letras que parecen números (9BESI90I7) se leen como números. */
function leerLetrasComoNumeros(t: string): string {
  return t.replace(/[a-z0-9]+/g, w => /\d/.test(w) && /^[0-9oqilzeahsgtb]+$/.test(w)
    ? w.replace(/[a-z]/g, c => LETRA_NUMERO[c]) : w);
}

const CENTENAS: Record<string, number> = { cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 };
const DECENAS: Record<string, number> = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const ESPECIALES: Record<string, number> = { diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29 };
const UNIDADES: Record<string, number> = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 };
const alt = (o: Record<string, number>) => Object.keys(o).sort((a, b) => b.length - a.length).join('|');
const HABLADO = new RegExp(`\\b(?:(${alt(CENTENAS)})(?:\\s+(?:(${alt(DECENAS)})(?:\\s+y\\s+(${alt(UNIDADES)}))?|(${alt(ESPECIALES)})|(${alt(UNIDADES)})))?|(${alt(DECENAS)})(?:\\s+y\\s+(${alt(UNIDADES)}))?|(${alt(ESPECIALES)}))\\b`, 'g');

/** Números dichos como se hablan (noventa y ocho, quinientos diecinueve) pasan a cifras. */
function convertirHablados(t: string): string {
  return t.replace(HABLADO, (_m, c, d1, u1, e1, u2, d2, u3, e2) => {
    const n = (c ? CENTENAS[c] : 0) + (d1 ? DECENAS[d1] : 0) + (u1 ? UNIDADES[u1] : 0) + (e1 ? ESPECIALES[e1] : 0)
      + (u2 ? UNIDADES[u2] : 0) + (d2 ? DECENAS[d2] : 0) + (u3 ? UNIDADES[u3] : 0) + (e2 ? ESPECIALES[e2] : 0);
    return String(n);
  });
}

const PEGADOS = /\b(?:cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve){3,}\b/g;

function separarPegados(t: string): string {
  return t.replace(PEGADOS, w => w.replace(/cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve/g, x => x + ' '));
}

function secuencia(t: string): string {
  t = convertirHablados(separarPegados(leerLetrasComoNumeros(t)));
  let out = '';
  let grupoAnterior = 0;
  let sepSoloEspacio = false;
  let haySep = false;
  for (const m of t.matchAll(TOKEN)) {
    const tok = m[0];
    let digitos: string | null = null;
    if (/^\d/.test(tok)) {
      digitos = tok;
    } else if (/^\p{L}/u.test(tok)) {
      const n = NUMEROS[tok];
      if (n !== undefined) {
        digitos = n;
      } else if (/^[oils]$/.test(tok) && grupoAnterior > 0) {
        digitos = tok === 'o' ? '0' : tok === 's' ? '5' : '1';
      } else if ((tok === 'y' || tok === 'e' || tok === 'mil') && grupoAnterior > 0) {
        haySep = true;
        sepSoloEspacio = false;
        continue;
      } else {
        out += '|';
        grupoAnterior = 0;
        haySep = false;
        continue;
      }
    } else {
      if (tok.length > 6) {
        out += '|';
        grupoAnterior = 0;
        haySep = false;
      } else {
        sepSoloEspacio = tok.trim() === '';
        haySep = true;
      }
      continue;
    }
    if (grupoAnterior > 0 && haySep && sepSoloEspacio && (grupoAnterior > 3 || digitos.length > 3)) {
      out += '|';
      grupoAnterior = 0;
    }
    out += digitos;
    grupoAnterior = digitos.length;
    haySep = false;
  }
  return out;
}

/**
 * Celular salpicado en una frase: 3 o más números cortos separados por palabras
 * (98 soles 3 días 519 minutos...) que juntos forman 9 dígitos que empiezan con 9.
 */
function celularSalpicado(t: string): boolean {
  const g = secuencia(t.replace(FECHA, ' ').replace(HORA, ' ')).split('|').filter(Boolean);
  for (let i = 0; i < g.length; i++) {
    if (g[i][0] !== '9' || g[i].length > 3) continue;
    let junto = '';
    for (let j = i; j < g.length && g[j].length <= 3; j++) {
      junto += g[j];
      if (junto.length >= 9 && j - i >= 2) return true;
    }
  }
  return false;
}

/** 5 dígitos o más seguidos que empiezan con 9: el comienzo de un celular. */
function pareceCelular(t: string): boolean {
  return secuencia(t).split('|').some(p => p.length >= 5 && p[0] === '9');
}

function maxDigitos(t: string): number {
  return Math.max(0, ...secuencia(t).split('|').map(p => p.length));
}

function digitos(t: string): string {
  return secuencia(t).replace(/[^0-9]/g, '');
}

function esParteDeNumero(t: string): boolean {
  if (!digitos(t)) return false;
  let letras = convertirHablados(t).replace(/\by\b/g, '').replace(/[^a-z]/g, '');
  for (const w of Object.keys(NUMEROS)) letras = letras.split(w).join('');
  return letras.length <= 3;
}

/** Teléfono enviado en varios mensajes, aunque haya relleno en medio (igual que en el servidor). */
function numeroEnPartes(actual: string, recientes: string[]): 0 | 1 | 2 {
  const partes: string[] = [];
  let seguidos = '';
  for (const r of recientes) {
    const rn = limpiarNoContacto(normalizar(r));
    if (esParteDeNumero(rn)) {
      const d = digitos(rn);
      partes.push(d);
      seguidos += d;
    } else {
      seguidos = '';
    }
  }
  const dActual = digitos(actual);
  if (seguidos.length + dActual.length >= 7) return 2;
  partes.push(dActual);
  let junto = '';
  let leve = false;
  for (let i = partes.length - 1; i >= 0; i--) {
    junto = partes[i] + junto;
    const cortas = partes.length - i >= 2 && partes.slice(i).every(p => p.length <= 3);
    if (junto.length >= 5 && junto[0] === '9' && cortas) return 2;
    if (junto.length >= 3 && junto[0] === '9' && cortas) leve = true;
    if (junto.length >= 9) {
      if (junto.slice(-9)[0] === '9') return 2;
      if (junto.length >= 11 && junto.slice(-11).startsWith('519')) return 2;
    }
    if (junto.length > 13) break;
  }
  return leve ? 1 : 0;
}

/**
 * Memoria larga: pedazos de número sueltos de toda la conversación, sin límite de tiempo. Si con el actual
 * completan 9 cifras que empiezan con 9, el mensaje se frena (no sale ni cuenta como oportunidad).
 */
function numeroEnHistorial(actual: string, historial: string[]): boolean {
  const partes: string[] = [];
  for (const r of historial) {
    const rn = limpiarNoContacto(normalizar(r));
    if (esParteDeNumero(rn)) partes.push(digitos(rn));
  }
  partes.push(digitos(actual));
  let junto = '';
  let n = 0;
  for (let i = partes.length - 1; i >= 0; i--) {
    if (partes[i].length > 4) break;
    junto = partes[i] + junto;
    n++;
    if (junto.length >= 9) return n >= 3 && junto[junto.length - 9] === '9';
  }
  return false;
}

const PIEZA_CORREO = /^\s*(@|\(at\)|\[at\]|arroba|at|punto|dot|\.?\s*(com|pe|net|org|io|co|app)|punto\s*(com|pe|net|org)|www\.?|https?:?\/*)\s*$/;
const TIENE_PIEZA = /@|arroba|\(at\)|www|https?|^\s*(\.|punto|dot)/;

/** Correo o enlace escrito en pedazos, un mensaje por parte (saul, @, gm, .com). */
function correoEnPartes(t: string, recientes: string[]): string | null {
  const cortos: string[] = [];
  for (let i = recientes.length - 1; i >= 0 && cortos.length < 6; i--) {
    const r = normalizar(recientes[i]).trim();
    if (r.length > 20) break;
    cortos.unshift(r);
  }
  const piezas = [...cortos, t.trim()];
  if (!piezas.some(p => TIENE_PIEZA.test(p))) return null;
  for (let k = 0; k < piezas.length - 1; k++) {
    const junto = piezas.slice(k).join('');
    if (CORREO.test(junto)) return MOTIVOS_CONTACTO.correo;
    if (URL.test(junto) || PUNTO_COM.test(piezas.slice(k).join(' '))) return MOTIVOS_CONTACTO.enlace;
  }
  return null;
}

/**
 * Devuelve el motivo si el texto parece traer un dato de contacto, o null si está bien.
 * `recientes`: mensajes propios recientes de la misma conversación, del más antiguo al más nuevo.
 */
export function revisarContacto(texto: string, conDireccion = true, recientes: string[] = [], historial: string[] = []): string | null {
  if (!texto || !texto.trim()) return null;
  const t = normalizar(texto);
  const sinFechas = limpiarNoContacto(t);
  if (URL.test(t) || PUNTO_COM.test(t)) return MOTIVOS_CONTACTO.enlace;
  if (t.trim().length <= 20 && recientes.length) {
    const partes = correoEnPartes(t, recientes);
    if (partes) return partes;
  }
  if (PIEZA_CORREO.test(t)) return MOTIVOS_CONTACTO.correoEnPartes;
  if (CORREO.test(t)) return MOTIVOS_CONTACTO.correo;
  if (PAGO.test(t) || PAGO.test(numerosComoLetras(t))) return MOTIVOS_CONTACTO.pago;
  if (FUERA.test(t)) return MOTIVOS_CONTACTO.fuera;
  if (contieneRed(t) || ARROBA_USUARIO.test(t)) return MOTIVOS_CONTACTO.red;
  if (PREFIJO.test(sinFechas) || maxDigitos(sinFechas) >= 7 || pareceCelular(sinFechas) || celularSalpicado(t)) return MOTIVOS_CONTACTO.telefono;
  if (recientes.length && /\d/.test(digitos(t))
      && celularSalpicado([...recientes.slice(-6).map(normalizar), t].join(' msj '))) return MOTIVOS_CONTACTO.telefono;
  if (recientes.length && esParteDeNumero(sinFechas)) {
    const partes = numeroEnPartes(sinFechas, recientes);
    if (partes === 2) return MOTIVOS_CONTACTO.telefono;
    if (partes === 1) return MOTIVOS_CONTACTO.enPartes;
  }
  if (historial.length && esParteDeNumero(sinFechas) && numeroEnHistorial(sinFechas, historial)) return MOTIVOS_CONTACTO.enPartes;
  if (conDireccion && DIRECCION.test(sinFechas)) return MOTIVOS_CONTACTO.direccion;
  return null;
}

export const OCULTO = '(oculto por Pacta)';

export interface Analisis {
  /** enviar: pasa tal cual; ocultar: sale con los datos tapados; frenar: no sale ni cuenta; bloquear: no sale y cuenta. */
  accion: 'enviar' | 'ocultar' | 'frenar' | 'bloquear';
  motivo: string | null;
  texto: string;
}

/** Misma longitud que el original: minúsculas y sin tildes, letra por letra. */
function base(t: string): string {
  let out = '';
  for (const ch of t) {
    const b = ch.toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '');
    out += b.length === ch.length ? b : ch;
  }
  return out;
}

const PALABRAS_NUMERO = new Set([...Object.keys(NUMEROS), ...Object.keys(CENTENAS), ...Object.keys(DECENAS),
  ...Object.keys(ESPECIALES), ...Object.keys(UNIDADES), 'y', 'mil']);
const CONECTORES = new Set(['y', 'mil', 'un', 'una']);

/** Tramos de números (en cifras, palabras o letras que parecen números) que forman un teléfono o una cuenta. */
function tramosNumericos(b: string): [number, number][] {
  const toks = [...b.matchAll(/[a-z0-9]+|[^a-z0-9]+/g)].map(m => ({ s: m.index!, e: m.index! + m[0].length, t: m[0] }));
  const esNum = (t: string) => /\d/.test(t) ? /^[0-9oqilzeahsgtb]+$/.test(t) : PALABRAS_NUMERO.has(t) || PEGADOS.test(t) && !(PEGADOS.lastIndex = 0);
  const out: [number, number][] = [];
  let i = 0;
  while (i < toks.length) {
    if (!/[a-z0-9]/.test(toks[i].t) || !esNum(toks[i].t) || CONECTORES.has(toks[i].t)) { i++; continue; }
    let j = i, fin = i;
    while (j + 1 < toks.length) {
      const sep = toks[j + 1];
      if (/[a-z0-9]/.test(sep.t)) { if (esNum(sep.t)) { j++; if (!CONECTORES.has(sep.t)) fin = j; continue; } break; }
      if (sep.t.length > 3 || /[\n]/.test(sep.t)) break;
      if (j + 2 < toks.length && esNum(toks[j + 2].t)) { j += 2; if (!CONECTORES.has(toks[j].t)) fin = j; continue; }
      break;
    }
    const tramo = b.slice(toks[i].s, toks[fin].e);
    const limpio = limpiarNoContacto(tramo);
    if (maxDigitos(limpio) >= 7 || pareceCelular(limpio) || digitos(limpio).length >= 9) out.push([toks[i].s, toks[fin].e]);
    i = fin + 1;
  }
  return out;
}

function tramos(b: string): [number, number][] {
  const out: [number, number][] = [];
  const agregar = (re: RegExp) => { for (const m of b.matchAll(new RegExp(re.source, 'g'))) { const k = m[0].search(/\S/); out.push([m.index! + Math.max(k, 0), m.index! + m[0].length]); } };
  agregar(CORREO); agregar(URL); agregar(PUNTO_COM); agregar(ARROBA_USUARIO);
  out.push(...tramosNumericos(b));
  out.sort((x, y) => x[0] - y[0]);
  const unidos: [number, number][] = [];
  for (const t of out) {
    const u = unidos[unidos.length - 1];
    if (u && t[0] <= u[1]) u[1] = Math.max(u[1], t[1]); else unidos.push([...t] as [number, number]);
  }
  return unidos;
}

/** Hay intención de salir de Pacta, más allá de un dato suelto. */
function hayIntencion(t: string, conDireccion: boolean): boolean {
  return FRASE_CONTACTO.test(t) || SOCIAL_INTENCION.test(t) || REDES_CORTAS.test(t) || FUERA.test(t)
    || PAGO.test(t) || PAGO.test(numerosComoLetras(t)) || (conDireccion && DIRECCION.test(limpiarNoContacto(t)))
    || contieneRed(t.replace(/@\s*[a-z0-9._]{3,}/g, ' '));
}

/** Decide qué pasa con un mensaje: se envía, se envía con datos ocultos, se frena o se bloquea. */
export function analizarMensaje(texto: string, conDireccion = true, recientes: string[] = [], historial: string[] = []): Analisis {
  const motivo = revisarContacto(texto, conDireccion, recientes, historial);
  if (!motivo) return { accion: 'enviar', motivo: null, texto };
  if (MOTIVOS_LEVES.includes(motivo)) return { accion: 'frenar', motivo, texto };
  const t = normalizar(texto);
  const datos = [MOTIVOS_CONTACTO.telefono, MOTIVOS_CONTACTO.correo, MOTIVOS_CONTACTO.enlace, MOTIVOS_CONTACTO.red];
  if (datos.includes(motivo) && !hayIntencion(t, conDireccion)) {
    const b = base(texto);
    const ts = tramos(b);
    if (ts.length) {
      let out = texto;
      for (const [s, e] of [...ts].reverse()) out = out.slice(0, s) + OCULTO + out.slice(e);
      const resto = revisarContacto(out.split(OCULTO).join(' '), conDireccion, []);
      if (!resto) return { accion: 'ocultar', motivo, texto: out };
    }
  }
  return { accion: 'bloquear', motivo, texto };
}
