import { CommonModule } from '@angular/common';
import { Component, Directive, ElementRef, Input, OnChanges, OnDestroy, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { environment } from 'src/enviroments/enviroment';

import { ArchivoService } from 'src/app/core/services/archivo.service';
import { Persona } from 'src/app/core/services/trabajo.service';

@Directive({
  selector: '[ptSrc]',
  standalone: true
})
export class ImagenSeguraDirective implements OnChanges, OnDestroy {

  @Input() ptSrc = '';

  private sub?: Subscription;

  constructor(private el: ElementRef<HTMLImageElement | HTMLIFrameElement | HTMLVideoElement>, private archivos: ArchivoService) {}

  ngOnChanges(): void {
    this.sub?.unsubscribe();
    if (!this.ptSrc) return;
    this.sub = this.archivos.url(this.ptSrc).subscribe(url => {
      this.el.nativeElement.setAttribute('src', url);
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
}

@Component({
  selector: 'pt-estrellas',
  standalone: true,
  imports: [CommonModule],
  template: `<span class="pt-estrellas" [style.font-size.px]="tam" [attr.aria-label]="valor + ' de 5'"><span *ngFor="let e of lista" [class.apagada]="e > redondeo">★</span></span>`
})
export class EstrellasComponent {
  @Input() valor = 0;
  @Input() tam = 14;
  readonly lista = [1, 2, 3, 4, 5];

  get redondeo(): number {
    return Math.round(this.valor || 0);
  }
}

@Component({
  selector: 'pt-avatar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <img *ngIf="url && !fallo(); else iniciales" class="pt-avatar" [src]="url" (error)="fallo.set(true)" [alt]="persona?.nombre || ''" [style.width.px]="tam" [style.height.px]="tam" [style.flex-basis.px]="tam" [style.border-radius.px]="radio">
    <ng-template #iniciales>
      <img *ngIf="persona?.tipo === 'EMPLEADOR'; else letras" class="pt-avatar" src="empresa.svg" alt="" [style.width.px]="tam" [style.height.px]="tam" [style.flex-basis.px]="tam" [style.border-radius.px]="radio">
    </ng-template>
    <ng-template #letras>
      <span class="pt-avatar" [style.width.px]="tam" [style.height.px]="tam" [style.flex-basis.px]="tam" [style.border-radius.px]="radio" [style.font-size.px]="tam * 0.36">{{ persona?.iniciales || 'PT' }}</span>
    </ng-template>`
})
export class AvatarComponent {
  @Input() persona?: Persona | null;
  @Input() tam = 44;
  @Input() radio = 12;

  fallo = signal(false);

  get url(): string {
    const p = this.persona;
    if (!p || !p.tieneImagen) return '';
    return p.tipo === 'EMPLEADO'
      ? `${environment.apiUrl}empleados/perfil-publico/${p.id}/foto`
      : `${environment.apiUrl}empleadores/perfil-publico/${p.id}/logo`;
  }
}

export function formatoMonto(valor: number | null | undefined): string {
  const n = Number(valor || 0);
  return 'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function formatoFecha(valor: string | null | undefined): string {
  if (!valor) return '';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(valor)) return valor;
  const d = new Date(valor.length === 10 ? valor + 'T00:00:00' : valor);
  if (isNaN(d.getTime())) return valor;
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatoHora(valor: string | null | undefined): string {
  if (!valor) return '';
  const d = new Date(valor);
  if (isNaN(d.getTime())) return '';
  const hoy = new Date();
  if (d.toDateString() === hoy.toDateString()) {
    return d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
}

export function formatoTamano(bytes: number | null | undefined): string {
  const b = Number(bytes || 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}

export function bloquearScroll(activo: boolean): void {
  document.documentElement.style.overflow = activo ? 'hidden' : '';
}
