import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, HostListener, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Observable, concat, defer, last, of } from 'rxjs';

import { CatalogoItem } from 'src/app/core/models/catalogo';
import { ArchivoService } from 'src/app/core/services/archivo.service';
import { CatalogoService } from 'src/app/core/services/catalogo';
import { Medio, PerfilExtraService, Pieza } from 'src/app/core/services/perfil-extra.service';
import { ImagenSeguraDirective, bloquearScroll } from '../comunes/comunes';

const MAX_MEDIOS = 10;

/** Archivo en el formulario: uno ya guardado (id) o uno nuevo por subir (file). */
interface MedioForm { id?: number; file?: File; url?: string; tipo: string; }

const NOMBRES_PLATAFORMA: Record<string, string> = {
  INSTAGRAM: 'Instagram',
  FACEBOOK: 'Facebook',
  DRIVE: 'Drive',
  OTRO: 'Enlace'
};

@Component({
  selector: 'pt-portafolio',
  standalone: true,
  imports: [CommonModule, FormsModule, ImagenSeguraDirective],
  templateUrl: './portafolio.html',
  styleUrl: './perfil-secciones.scss'
})
export class PortafolioComponent implements OnInit {

  @Input() editable = false;
  @Input() tipo: 'empleados' | 'empleadores' = 'empleados';
  @Input() id?: number;
  @Input() categoriaPrioritaria = '';
  @Input() tres = false;

  lista: Pieza[] = [];
  cargando = true;
  categorias: CatalogoItem[] = [];

  modo: '' | 'ver' | 'editar' = '';
  actual: Pieza | null = null;
  fuente: 'archivo' | 'enlace' = 'archivo';
  form = { titulo: '', descripcion: '', idCategoria: '', enlace: '' };
  /** Carrusel en el formulario: lo guardado que se mantiene y lo nuevo por subir, en orden. */
  medios: MedioForm[] = [];
  private quitados: number[] = [];
  /** Posición en el carrusel del visor. */
  indice = 0;
  error = '';
  guardando = false;

  private embeds = new Map<string, SafeResourceUrl | null>();

  constructor(
    private servicio: PerfilExtraService,
    private catalogo: CatalogoService,
    private archivos: ArchivoService,
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargar();
    if (this.editable) {
      this.catalogo.listarCategorias().subscribe({ next: r => { this.categorias = r.data || []; } });
    }
  }

  get ordenadas(): Pieza[] {
    if (!this.categoriaPrioritaria) return this.lista;
    const c = this.categoriaPrioritaria.toLowerCase();
    return [...this.lista].sort((a, b) =>
      Number((b.categoria || '').toLowerCase() === c) - Number((a.categoria || '').toLowerCase() === c));
  }

  cargar(): void {
    const obs = this.editable ? this.servicio.portafolio() : this.servicio.portafolio(this.tipo, this.id);
    obs.subscribe({
      next: l => { this.lista = l; this.cargando = false; this.cdr.detectChanges(); },
      error: () => { this.cargando = false; this.cdr.detectChanges(); }
    });
  }

  ruta(p: Pieza): string {
    return this.servicio.rutaPieza(p.id);
  }

  listaMedios(p: Pieza | null): Medio[] {
    return p?.medios || [];
  }

  rutaMedio(p: Pieza, m: Medio): string {
    return this.servicio.rutaMedio(p.id, m.id);
  }

  medioActual(p: Pieza): Medio | null {
    const l = this.listaMedios(p);
    return l[Math.min(this.indice, l.length - 1)] || null;
  }

  esImagenM(m: Medio | MedioForm | null): boolean {
    return !!this.tipoDe(m)?.startsWith('image/');
  }

  esVideoM(m: Medio | MedioForm | null): boolean {
    return !!this.tipoDe(m)?.startsWith('video/');
  }

  esPdfM(m: Medio | MedioForm | null): boolean {
    return this.tipoDe(m) === 'application/pdf';
  }

  private tipoDe(m: Medio | MedioForm | null): string | null {
    if (!m) return null;
    return 'contentType' in m ? m.contentType : m.tipo;
  }

  irA(i: number): void {
    const n = this.listaMedios(this.actual).length;
    if (!n) return;
    this.indice = (i + n) % n;
  }

  @HostListener('document:keydown', ['$event'])
  teclas(e: KeyboardEvent): void {
    if (this.modo !== 'ver') return;
    if (e.key === 'ArrowLeft') this.irA(this.indice - 1);
    else if (e.key === 'ArrowRight') this.irA(this.indice + 1);
    else if (e.key === 'Escape') this.cerrar();
  }

  esImagen(p: Pieza | null): boolean {
    return !!p?.tieneArchivo && !!p.contentType?.startsWith('image/');
  }

  esVideo(p: Pieza | null): boolean {
    return !!p?.tieneArchivo && !!p.contentType?.startsWith('video/');
  }

  esPdf(p: Pieza | null): boolean {
    return !!p?.tieneArchivo && p.contentType === 'application/pdf';
  }

  nombrePlataforma(p: Pieza): string {
    return NOMBRES_PLATAFORMA[p.plataforma || 'OTRO'];
  }

  embed(enlace: string | null): SafeResourceUrl | null {
    if (!enlace) return null;
    if (this.embeds.has(enlace)) return this.embeds.get(enlace) || null;
    const url = this.urlEmbed(enlace);
    const seguro = url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
    this.embeds.set(enlace, seguro);
    return seguro;
  }

  esInstagram(enlace: string | null): boolean {
    return !!enlace && enlace.includes('instagram.com');
  }

  private urlEmbed(enlace: string): string | null {
    const ig = enlace.match(/instagram\.com\/(?:[^/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
    if (ig) return `https://www.instagram.com/${ig[1] === 'reels' ? 'reel' : ig[1]}/${ig[2]}/embed/`;
    const drive = enlace.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([A-Za-z0-9_-]+)/);
    if (drive) return `https://drive.google.com/file/d/${drive[1]}/preview`;
    if (/facebook\.com|fb\.watch/.test(enlace)) {
      const video = /\/videos\/|fb\.watch|\/reel\//.test(enlace);
      return `https://www.facebook.com/plugins/${video ? 'video' : 'post'}.php?href=${encodeURIComponent(enlace)}&show_text=false`;
    }
    return null;
  }

  ver(p: Pieza): void {
    this.actual = p;
    this.indice = 0;
    this.modo = 'ver';
    bloquearScroll(true);
  }

  abrirNuevo(): void {
    this.actual = null;
    this.form = { titulo: '', descripcion: '', idCategoria: '', enlace: '' };
    this.fuente = 'archivo';
    this.limpiarArchivo();
    this.error = '';
    this.modo = 'editar';
    bloquearScroll(true);
  }

  editar(p: Pieza): void {
    this.actual = p;
    this.form = {
      titulo: p.titulo,
      descripcion: p.descripcion || '',
      idCategoria: p.idCategoria ? String(p.idCategoria) : '',
      enlace: p.enlace || ''
    };
    this.fuente = p.tipo === 'ENLACE' ? 'enlace' : 'archivo';
    this.limpiarArchivo();
    this.medios = this.listaMedios(p).map(m => ({ id: m.id, tipo: m.contentType || '' }));
    this.error = '';
    this.modo = 'editar';
  }

  elegirArchivos(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    input.value = '';
    this.error = '';
    for (const f of files) {
      if (this.medios.length >= MAX_MEDIOS) {
        this.error = `Cada pieza admite hasta ${MAX_MEDIOS} imágenes o videos.`;
        break;
      }
      const tipo = f.type || '';
      const url = tipo.startsWith('image/') || tipo.startsWith('video/') ? URL.createObjectURL(f) : '';
      this.medios.push({ file: f, url, tipo });
    }
  }

  quitarMedio(i: number): void {
    const m = this.medios[i];
    if (m.url) URL.revokeObjectURL(m.url);
    if (m.id !== undefined) this.quitados.push(m.id);
    this.medios.splice(i, 1);
  }

  rutaGuardado(m: MedioForm): string {
    return this.actual && m.id !== undefined ? this.servicio.rutaMedio(this.actual.id, m.id) : '';
  }

  private limpiarArchivo(): void {
    for (const m of this.medios) if (m.url) URL.revokeObjectURL(m.url);
    this.medios = [];
    this.quitados = [];
  }

  cerrar(): void {
    this.modo = '';
    this.limpiarArchivo();
    bloquearScroll(false);
  }

  guardar(): void {
    if (!this.form.titulo.trim()) {
      this.error = 'Escribe un título.';
      return;
    }
    const enlace = this.form.enlace.trim();
    if (this.fuente === 'enlace' && !enlace) {
      this.error = 'Pega el enlace de la publicación.';
      return;
    }
    if (this.fuente === 'archivo' && !this.medios.length) {
      this.error = 'Sube al menos una imagen, video o PDF.';
      return;
    }
    if (this.fuente === 'archivo' && this.medios.length > 1 && this.medios.some(m => this.esPdfM(m))) {
      this.error = 'El PDF va solo. Para un carrusel usa imágenes o videos.';
      return;
    }
    const datos = new FormData();
    datos.append('titulo', this.form.titulo.trim());
    if (this.form.descripcion.trim()) datos.append('descripcion', this.form.descripcion.trim());
    if (this.form.idCategoria) datos.append('idCategoria', this.form.idCategoria);
    if (this.fuente === 'enlace') datos.append('enlace', enlace);
    const nuevos = this.fuente === 'archivo' ? this.medios.filter(m => m.file).map(m => m.file as File) : [];
    const quitados = this.fuente === 'archivo' ? [...this.quitados] : [];
    // Pieza nueva: el primer archivo va como portada; el resto se sube uno por uno.
    const id = this.actual?.id;
    if (!id && nuevos.length) datos.append('archivo', nuevos.shift() as File);
    this.guardando = true;
    this.servicio.guardarPieza(datos, id).subscribe({
      next: pieza => {
        const pasos: Observable<unknown>[] = [
          ...nuevos.map(f => defer(() => this.servicio.agregarMedio(pieza.id, f))),
          // Quitar al final: si se quita la portada, la siguiente toma su lugar.
          ...quitados.sort((a, b) => b - a).map(m => defer(() => this.servicio.quitarMedio(pieza.id, m)))
        ];
        (pasos.length ? concat(...pasos).pipe(last()) : of(null)).subscribe({
          next: () => this.terminarGuardado(pieza.id),
          error: err => { this.guardando = false; this.error = err?.error?.message || 'Se guardó la pieza, pero no todos los archivos.'; this.cargar(); this.cdr.detectChanges(); }
        });
      },
      error: err => { this.guardando = false; this.error = err?.error?.message || 'No se pudo guardar.'; this.cdr.detectChanges(); }
    });
  }

  private terminarGuardado(id: number): void {
    this.archivos.olvidar(this.servicio.rutaPieza(id));
    this.guardando = false;
    this.cerrar();
    this.cargar();
  }

  eliminar(): void {
    if (!this.actual || !confirm('¿Eliminar esta pieza?')) return;
    this.servicio.eliminarPieza(this.actual.id).subscribe({
      next: () => { this.cerrar(); this.cargar(); },
      error: err => { this.error = err?.error?.message || 'No se pudo eliminar.'; this.cdr.detectChanges(); }
    });
  }

  abrirEnlace(p: Pieza): void {
    if (p.enlace) window.open(p.enlace, '_blank', 'noopener');
  }
}
