/** Límite del servidor por archivo y tamaño al que se apunta al comprimir (con margen). */
const LIMITE = 20 * 1024 * 1024;
const OBJETIVO = 17 * 1024 * 1024;
/** Lado mayor del video final (720p) y de las imágenes grandes. */
const LADO_VIDEO = 1280;
const LADO_IMAGEN = 2560;
const AUDIO_BPS = 96_000;

/** Deja el archivo listo para subir: comprime videos de más de 17 MB e imágenes de más de 5 MB. */
export async function prepararArchivo(f: File, progreso: (p: number) => void = () => {}): Promise<File> {
  if (f.type.startsWith('video/') && f.size > OBJETIVO) return comprimirVideo(f, progreso);
  if (f.type.startsWith('image/') && f.type !== 'image/gif' && f.size > 5 * 1024 * 1024) return comprimirImagen(f);
  return f;
}

function par(n: number): number {
  return Math.max(2, Math.round(n / 2) * 2);
}

async function comprimirVideo(f: File, progreso: (p: number) => void): Promise<File> {
  if (typeof VideoEncoder === 'undefined') {
    throw new Error('Este navegador no puede comprimir videos. Usa Chrome o Edge, o sube videos de menos de 20 MB.');
  }
  const mb = await import('mediabunny');
  const input = new mb.Input({ source: new mb.BlobSource(f), formats: mb.ALL_FORMATS });
  const pista = await input.getPrimaryVideoTrack();
  if (!pista) throw new Error(`No se pudo leer el video "${f.name}".`);
  const duracion = Math.max(1, await input.computeDuration());
  const ancho = await pista.getDisplayWidth();
  const alto = await pista.getDisplayHeight();
  const escala = Math.min(1, LADO_VIDEO / Math.max(ancho, alto));
  const bps = Math.min(3_000_000, Math.floor((OBJETIVO * 8) / duracion - AUDIO_BPS));
  if (bps < 250_000) throw new Error(`"${f.name}" es muy largo para el portafolio. Usa un video de hasta 8 minutos.`);
  const audio = (await mb.canEncodeAudio('aac')) ? 'aac' : 'opus';

  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new mb.BufferTarget() });
  const conversion = await mb.Conversion.init({
    input,
    output,
    video: { width: par(ancho * escala), height: par(alto * escala), fit: 'contain', codec: 'avc', bitrate: bps, forceTranscode: true },
    audio: { codec: audio, bitrate: AUDIO_BPS }
  });
  if (!conversion.isValid) throw new Error(`No se pudo comprimir "${f.name}" en este navegador.`);
  conversion.onProgress = p => progreso(p);
  await conversion.execute();
  const buffer = output.target.buffer;
  if (!buffer) throw new Error(`No se pudo comprimir "${f.name}".`);
  if (buffer.byteLength > LIMITE) throw new Error(`"${f.name}" sigue pesando más de 20 MB después de comprimirlo.`);
  return new File([buffer], f.name.replace(/\.[^.]+$/, '') + '.mp4', { type: 'video/mp4' });
}

async function comprimirImagen(f: File): Promise<File> {
  const bmp = await createImageBitmap(f);
  const escala = Math.min(1, LADO_IMAGEN / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * escala);
  canvas.height = Math.round(bmp.height * escala);
  canvas.getContext('2d')?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.85));
  if (!blob || blob.size >= f.size) return f;
  return new File([blob], f.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}
