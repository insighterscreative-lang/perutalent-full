import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

import { CatalogoItem } from 'src/app/core/models/catalogo';
import { ArchivoService } from 'src/app/core/services/archivo.service';
import { CatalogoService } from 'src/app/core/services/catalogo';
import { PerfilExtraService, Pieza } from 'src/app/core/services/perfil-extra.service';
import { ImagenSeguraDirective, bloquearScroll } from '../comunes/comunes';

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
  archivo: File | null = null;
  vistaLocal = '';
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
    this.error = '';
    this.modo = 'editar';
  }

  elegirArchivo(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const f = input.files?.[0] || null;
    input.value = '';
    if (!f) return;
    this.limpiarArchivo();
    this.archivo = f;
    if (f.type.startsWith('image/') || f.type.startsWith('video/')) this.vistaLocal = URL.createObjectURL(f);
  }

  private limpiarArchivo(): void {
    if (this.vistaLocal) URL.revokeObjectURL(this.vistaLocal);
    this.vistaLocal = '';
    this.archivo = null;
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
    if (this.fuente === 'archivo' && !this.archivo && !(this.actual?.tieneArchivo)) {
      this.error = 'Sube un archivo.';
      return;
    }
    const datos = new FormData();
    datos.append('titulo', this.form.titulo.trim());
    if (this.form.descripcion.trim()) datos.append('descripcion', this.form.descripcion.trim());
    if (this.form.idCategoria) datos.append('idCategoria', this.form.idCategoria);
    if (this.fuente === 'enlace') datos.append('enlace', enlace);
    if (this.fuente === 'archivo' && this.archivo) datos.append('archivo', this.archivo);
    this.guardando = true;
    const id = this.actual?.id;
    this.servicio.guardarPieza(datos, id).subscribe({
      next: () => {
        if (id) this.archivos.olvidar(this.servicio.rutaPieza(id));
        this.guardando = false;
        this.cerrar();
        this.cargar();
      },
      error: err => { this.guardando = false; this.error = err?.error?.message || 'No se pudo guardar.'; this.cdr.detectChanges(); }
    });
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
