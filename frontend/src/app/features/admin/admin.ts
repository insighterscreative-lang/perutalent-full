import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { CobroAdminService, PagoAdmin, PanelAdmin } from 'src/app/core/services/cobro-admin.service';
import { ESTADOS_PAGO } from 'src/app/core/services/trabajo.service';
import { formatoMonto } from 'src/app/shared/components/comunes/comunes';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

type Pestana = 'transferir' | 'historial' | 'suspendidas';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, TopbarComponent],
  templateUrl: './admin.html',
  styleUrl: './admin.scss'
})
export class AdminComponent implements OnInit {

  panel: PanelAdmin | null = null;
  cargando = true;
  error = '';
  aviso = '';
  pestana: Pestana = 'transferir';
  referencias: Record<number, string> = {};
  procesando = 0;

  readonly monto = formatoMonto;
  readonly estadosPago = ESTADOS_PAGO;
  readonly metodo: Record<string, string> = { BANCO: 'Cuenta bancaria', YAPE: 'Yape', PLIN: 'Plin' };

  constructor(private service: CobroAdminService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.service.panel().subscribe({
      next: p => { this.panel = p; this.cargando = false; this.cdr.detectChanges(); },
      error: err => {
        this.cargando = false;
        this.error = err?.error?.message || 'No se pudo cargar el panel.';
        this.cdr.detectChanges();
      }
    });
  }

  get porTransferir(): PagoAdmin[] {
    return (this.panel?.pagos || []).filter(p => p.estado === 'POR_LIBERAR');
  }

  get historial(): PagoAdmin[] {
    return (this.panel?.pagos || []).filter(p => p.estado !== 'POR_LIBERAR');
  }

  transferido(p: PagoAdmin): void {
    const ref = (this.referencias[p.id] || '').trim();
    if (ref.length < 3) {
      this.error = 'Escribe el número de operación de la transferencia.';
      return;
    }
    this.error = '';
    this.procesando = p.id;
    this.service.marcarTransferido(p.id, ref).subscribe({
      next: () => {
        this.procesando = 0;
        this.mostrarAviso('Pago marcado como transferido.');
        this.cargar();
      },
      error: err => {
        this.procesando = 0;
        this.error = err?.error?.message || 'No se pudo marcar el pago.';
        this.cdr.detectChanges();
      }
    });
  }

  reactivar(id: number): void {
    this.procesando = id;
    this.service.reactivar(id).subscribe({
      next: () => { this.procesando = 0; this.mostrarAviso('Cuenta reactivada.'); this.cargar(); },
      error: err => {
        this.procesando = 0;
        this.error = err?.error?.message || 'No se pudo reactivar la cuenta.';
        this.cdr.detectChanges();
      }
    });
  }

  copiar(texto: string | null | undefined): void {
    if (texto) navigator.clipboard?.writeText(texto).catch(() => {});
  }

  private mostrarAviso(t: string): void {
    this.aviso = t;
    this.cdr.detectChanges();
    setTimeout(() => { this.aviso = ''; this.cdr.detectChanges(); }, 4000);
  }
}
