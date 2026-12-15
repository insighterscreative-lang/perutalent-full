import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ArchivoService } from 'src/app/core/services/archivo.service';
import { Certificado, PerfilExtraService } from 'src/app/core/services/perfil-extra.service';
import { ImagenSeguraDirective, bloquearScroll, formatoFecha } from '../comunes/comunes';

@Component({
  selector: 'pt-certificados',
  standalone: true,
  imports: [CommonModule, FormsModule, ImagenSeguraDirective],
  templateUrl: './certificados.html',
  styleUrl: './perfil-secciones.scss'
})
export class CertificadosComponent implements OnInit {

  @Input() editable = false;
  @Input() idEmpleado?: number;
  @Input() oculto = false;

  lista: Certificado[] = [];
  cargando = true;

  modo: '' | 'ver' | 'editar' = '';
  actual: Certificado | null = null;
  form = { nombre: '', institucion: '', fechaEmision: '', enlaceVerificacion: '' };
  archivo: File | null = null;
  vistaLocal = '';
  error = '';
  guardando = false;

  readonly fecha = formatoFecha;

  constructor(private servicio: PerfilExtraService, public archivos: ArchivoService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.servicio.certificados(this.editable ? undefined : this.idEmpleado).subscribe({
      next: l => { this.lista = l; this.cargando = false; this.cdr.detectChanges(); },
      error: () => { this.cargando = false; this.cdr.detectChanges(); }
    });
  }

  ruta(c: Certificado): string {
    return this.servicio.rutaCertificado(c.id);
  }

  esImagen(c: Certificado | null): boolean {
    return !this.oculto && !!c?.contentType?.startsWith('image/');
  }

  esPdf(c: Certificado | null): boolean {
    return !this.oculto && c?.contentType === 'application/pdf';
  }

  ver(c: Certificado): void {
    if (this.oculto) return;
    this.actual = c;
    this.modo = 'ver';
    bloquearScroll(true);
  }

  abrirNuevo(): void {
    this.actual = null;
    this.form = { nombre: '', institucion: '', fechaEmision: '', enlaceVerificacion: '' };
    this.limpiarArchivo();
    this.error = '';
    this.modo = 'editar';
    bloquearScroll(true);
  }

  editar(c: Certificado): void {
    this.actual = c;
    this.form = {
      nombre: c.nombre,
      institucion: c.institucion,
      fechaEmision: c.fechaEmision || '',
      enlaceVerificacion: c.enlaceVerificacion || ''
    };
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
    if (f.type.startsWith('image/')) this.vistaLocal = URL.createObjectURL(f);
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
    if (!this.form.nombre.trim() || !this.form.institucion.trim()) {
      this.error = 'Completa el nombre y la institución.';
      return;
    }
    const datos = new FormData();
    datos.append('nombre', this.form.nombre.trim());
    datos.append('institucion', this.form.institucion.trim());
    if (this.form.fechaEmision) datos.append('fechaEmision', this.form.fechaEmision);
    if (this.form.enlaceVerificacion.trim()) datos.append('enlaceVerificacion', this.form.enlaceVerificacion.trim());
    if (this.archivo) datos.append('archivo', this.archivo);
    this.guardando = true;
    const id = this.actual?.id;
    this.servicio.guardarCertificado(datos, id).subscribe({
      next: () => {
        if (id) this.archivos.olvidar(this.servicio.rutaCertificado(id));
        this.guardando = false;
        this.cerrar();
        this.cargar();
      },
      error: err => { this.guardando = false; this.error = err?.error?.message || 'No se pudo guardar.'; this.cdr.detectChanges(); }
    });
  }

  eliminar(): void {
    if (!this.actual || !confirm('¿Eliminar este certificado?')) return;
    this.servicio.eliminarCertificado(this.actual.id).subscribe({
      next: () => { this.cerrar(); this.cargar(); },
      error: err => { this.error = err?.error?.message || 'No se pudo eliminar.'; this.cdr.detectChanges(); }
    });
  }

  descargar(c: Certificado): void {
    this.archivos.descargar(this.ruta(c), c.archivoNombre || c.nombre);
  }

  verificar(c: Certificado): void {
    if (c.enlaceVerificacion) window.open(c.enlaceVerificacion, '_blank', 'noopener');
  }
}
