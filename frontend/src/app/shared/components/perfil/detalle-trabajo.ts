import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Router } from '@angular/router';

import { TrabajoPerfil } from 'src/app/core/models/empleador';
import { ESTADOS_TRABAJO } from 'src/app/core/services/trabajo.service';
import { EstrellasComponent, formatoFecha, formatoMonto } from '../comunes/comunes';

@Component({
  selector: 'pt-detalle-trabajo',
  standalone: true,
  imports: [CommonModule, EstrellasComponent],
  template: `
    <div class="pt-capa" (click)="cerrar.emit()"></div>
    <div class="pt-dialogo" role="dialog" [attr.aria-label]="trabajo.titulo">
      <div class="pt-dialogo-cab">
        <h2>{{ trabajo.titulo }}</h2>
        <button type="button" class="pt-cerrar" aria-label="Cerrar" (click)="cerrar.emit()">×</button>
      </div>
      <div class="pt-dialogo-cuerpo">
        <div class="pt-chips">
          <span class="pt-badge" [ngClass]="estado.clase">{{ estado.texto }}</span>
          <span class="pt-chip" *ngIf="trabajo.categoria">{{ trabajo.categoria }}</span>
          <span class="pt-chip" *ngIf="trabajo.modalidad">{{ trabajo.modalidad }}</span>
        </div>
        <p class="pt-texto" *ngIf="trabajo.descripcion">{{ trabajo.descripcion }}</p>
        <div class="pt-g2">
          <div class="pt-dato" *ngIf="trabajo.contraparte"><span class="pt-dato-l">{{ vistaEmpleado ? 'Empresa' : 'Trabajador' }}</span><span class="pt-dato-v">{{ trabajo.contraparte }}</span></div>
          <div class="pt-dato" *ngIf="!trabajo.contraparte && trabajo.empleador"><span class="pt-dato-l">Empresa</span><span class="pt-dato-v">{{ trabajo.empleador }}</span></div>
          <div class="pt-dato" *ngIf="trabajo.distrito"><span class="pt-dato-l">Ubicación</span><span class="pt-dato-v">{{ trabajo.distrito }}</span></div>
          <div class="pt-dato" *ngIf="trabajo.tipoDuracion"><span class="pt-dato-l">Duración</span><span class="pt-dato-v">{{ trabajo.tipoDuracion }}</span></div>
          <div class="pt-dato" *ngIf="trabajo.fechaInicio"><span class="pt-dato-l">Inicio</span><span class="pt-dato-v">{{ fecha(trabajo.fechaInicio) }}</span></div>
          <div class="pt-dato" *ngIf="trabajo.fechaFin"><span class="pt-dato-l">Finalizó</span><span class="pt-dato-v">{{ fecha(trabajo.fechaFin) }}</span></div>
          <div class="pt-dato" *ngIf="dueno && trabajo.montoTotal"><span class="pt-dato-l">Monto</span><span class="pt-dato-v pt-monto">{{ monto(trabajo.montoTotal) }}</span></div>
        </div>
        <div class="pt-chips" *ngIf="trabajo.habilidades?.length">
          <span class="pt-chip" *ngFor="let h of trabajo.habilidades">{{ h.nombre }}</span>
        </div>
        <div class="resena" *ngIf="trabajo.puntuacion">
          <pt-estrellas [valor]="trabajo.puntuacion" [tam]="16"></pt-estrellas>
          <p class="pt-texto" *ngIf="trabajo.comentario">“{{ trabajo.comentario }}”</p>
        </div>
      </div>
      <div class="pt-dialogo-pie">
        <button type="button" class="pt-btn" (click)="cerrar.emit()">Cerrar</button>
        <button type="button" class="pt-btn pt-btn-p" *ngIf="dueno && trabajo.idPostulacion" (click)="abrirEnTrabajos()">Abrir en Trabajos</button>
      </div>
    </div>`,
  styles: [`.resena { display: flex; flex-direction: column; gap: 6px; padding: 14px; border-radius: 14px; background: var(--pt-panel2); border: 1px solid var(--pt-line); }`]
})
export class DetalleTrabajoComponent {

  @Input({ required: true }) trabajo!: TrabajoPerfil;
  @Input() dueno = false;
  @Input() vistaEmpleado = true;
  @Output() cerrar = new EventEmitter<void>();

  readonly fecha = formatoFecha;
  readonly monto = formatoMonto;

  constructor(private router: Router) {}

  get estado(): { texto: string; clase: string } {
    if (this.trabajo.estadoTrabajo) return ESTADOS_TRABAJO[this.trabajo.estadoTrabajo] || { texto: this.trabajo.estadoTrabajo, clase: '' };
    return this.trabajo.estadoOferta === 'ABIERTA' ? { texto: 'Abierta', clase: 'ok' } : { texto: 'Finalizada', clase: 'priv' };
  }

  abrirEnTrabajos(): void {
    document.documentElement.style.overflow = '';
    this.router.navigate(['/trabajos', this.trabajo.idPostulacion]);
  }
}
