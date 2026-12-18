import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from 'src/app/core/services/auth';
import { ESTADOS_PAGO, PagoTrabajo, ResumenPagos, TrabajoService } from 'src/app/core/services/trabajo.service';
import { formatoFecha, formatoMonto } from 'src/app/shared/components/comunes/comunes';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

@Component({
  selector: 'app-pagos',
  standalone: true,
  imports: [CommonModule, TopbarComponent],
  templateUrl: './pagos.html',
  styleUrl: './pagos.scss'
})
export class PagosComponent implements OnInit {

  resumen?: ResumenPagos;
  cargando = true;
  error = '';
  filtro: 'TODOS' | 'PENDIENTES' | 'LIBERADO' = 'TODOS';
  readonly estadosPago = ESTADOS_PAGO;

  readonly monto = formatoMonto;
  readonly fecha = formatoFecha;

  constructor(
    private trabajos: TrabajoService,
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  get esEmpleado(): boolean {
    return this.auth.tieneRol('ROLE_EMPLEADO');
  }

  get pagos(): PagoTrabajo[] {
    const lista = this.resumen?.pagos || [];
    if (this.filtro === 'TODOS') return lista;
    return this.filtro === 'LIBERADO' ? lista.filter(p => p.estado === 'LIBERADO') : lista.filter(p => p.estado !== 'LIBERADO');
  }

  ngOnInit(): void {
    this.trabajos.pagos().subscribe({
      next: r => { this.resumen = r; this.cargando = false; this.cdr.detectChanges(); },
      error: err => {
        this.cargando = false;
        this.error = err?.error?.message || 'No se pudieron cargar los pagos.';
        this.cdr.detectChanges();
      }
    });
  }

  verTrabajo(p: PagoTrabajo): void {
    this.router.navigate(['/trabajos', p.idPostulacion], { queryParams: { tab: 'pagos' } });
  }
}
