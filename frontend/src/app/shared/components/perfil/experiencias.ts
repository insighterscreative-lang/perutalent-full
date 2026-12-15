import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Experiencia, PerfilExtraService } from 'src/app/core/services/perfil-extra.service';
import { bloquearScroll } from '../comunes/comunes';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];

@Component({
  selector: 'pt-experiencias',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './experiencias.html',
  styleUrl: './perfil-secciones.scss'
})
export class ExperienciasComponent implements OnInit {

  @Input() editable = false;
  @Input() idEmpleado?: number;

  lista: Experiencia[] = [];
  cargando = true;

  modo: '' | 'ver' | 'editar' = '';
  actual: Experiencia | null = null;
  form = { cargo: '', empresa: '', fechaInicio: '', fechaFin: '', actual: false, descripcion: '' };
  error = '';
  guardando = false;

  constructor(private servicio: PerfilExtraService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.servicio.experiencias(this.editable ? undefined : this.idEmpleado).subscribe({
      next: l => { this.lista = l; this.cargando = false; this.cdr.detectChanges(); },
      error: () => { this.cargando = false; this.cdr.detectChanges(); }
    });
  }

  periodo(e: Experiencia): string {
    return `${this.mes(e.fechaInicio)} · ${e.actual ? 'Actualidad' : this.mes(e.fechaFin)}`;
  }

  duracion(e: Experiencia): string {
    const ini = new Date(e.fechaInicio + 'T00:00:00');
    const fin = e.actual || !e.fechaFin ? new Date() : new Date(e.fechaFin + 'T00:00:00');
    let meses = (fin.getFullYear() - ini.getFullYear()) * 12 + fin.getMonth() - ini.getMonth() + 1;
    meses = Math.max(meses, 1);
    const a = Math.floor(meses / 12);
    const m = meses % 12;
    return [a ? `${a} ${a === 1 ? 'año' : 'años'}` : '', m ? `${m} ${m === 1 ? 'mes' : 'meses'}` : ''].filter(Boolean).join(' ');
  }

  private mes(f: string | null): string {
    if (!f) return '';
    const [a, m] = f.split('-');
    return `${MESES[Number(m) - 1]} ${a}`;
  }

  ver(e: Experiencia): void {
    this.actual = e;
    this.modo = 'ver';
    bloquearScroll(true);
  }

  abrirNueva(): void {
    this.actual = null;
    this.form = { cargo: '', empresa: '', fechaInicio: '', fechaFin: '', actual: false, descripcion: '' };
    this.error = '';
    this.modo = 'editar';
    bloquearScroll(true);
  }

  editar(e: Experiencia): void {
    this.actual = e;
    this.form = {
      cargo: e.cargo,
      empresa: e.empresa,
      fechaInicio: (e.fechaInicio || '').slice(0, 7),
      fechaFin: (e.fechaFin || '').slice(0, 7),
      actual: e.actual,
      descripcion: e.descripcion || ''
    };
    this.error = '';
    this.modo = 'editar';
  }

  cerrar(): void {
    this.modo = '';
    bloquearScroll(false);
  }

  guardar(): void {
    const f = this.form;
    if (!f.cargo.trim() || !f.empresa.trim() || !f.fechaInicio || (!f.actual && !f.fechaFin)) {
      this.error = 'Completa cargo, empresa y fechas.';
      return;
    }
    this.guardando = true;
    this.servicio.guardarExperiencia({ ...f, fechaFin: f.actual ? null : f.fechaFin }, this.actual?.id).subscribe({
      next: () => { this.guardando = false; this.cerrar(); this.cargar(); },
      error: err => { this.guardando = false; this.error = err?.error?.message || 'No se pudo guardar.'; this.cdr.detectChanges(); }
    });
  }

  eliminar(): void {
    if (!this.actual || !confirm('¿Eliminar esta experiencia?')) return;
    this.servicio.eliminarExperiencia(this.actual.id).subscribe({
      next: () => { this.cerrar(); this.cargar(); },
      error: err => { this.error = err?.error?.message || 'No se pudo eliminar.'; this.cdr.detectChanges(); }
    });
  }
}
