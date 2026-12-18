import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { CobroAdminService, DatosCobro } from 'src/app/core/services/cobro-admin.service';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

const BANCOS = ['BCP', 'BBVA', 'Interbank', 'Scotiabank', 'BanBif', 'Banco de la Nación', 'Pichincha', 'Caja Arequipa', 'Caja Huancayo', 'Otro'];

@Component({
  selector: 'app-cobros',
  standalone: true,
  imports: [CommonModule, FormsModule, TopbarComponent],
  templateUrl: './cobros.html',
  styleUrl: './cobros.scss'
})
export class CobrosComponent implements OnInit {

  readonly bancos = BANCOS;
  readonly metodos = [
    { id: 'BANCO', nombre: 'Cuenta bancaria' },
    { id: 'YAPE', nombre: 'Yape' },
    { id: 'PLIN', nombre: 'Plin' }
  ];

  datos: Partial<DatosCobro> = { metodo: 'BANCO', banco: 'BCP', numero: '', cci: '', titular: '', documentoTitular: '' };
  cargando = true;
  guardando = false;
  error = '';
  aviso = '';

  constructor(private service: CobroAdminService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.service.misDatos().subscribe({
      next: d => {
        if (d) this.datos = { ...d, cci: d.cci || '', documentoTitular: d.documentoTitular || '', banco: d.banco || 'BCP' };
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => { this.cargando = false; this.cdr.detectChanges(); }
    });
  }

  guardar(): void {
    this.error = '';
    this.aviso = '';
    this.guardando = true;
    this.service.guardar(this.datos).subscribe({
      next: () => {
        this.guardando = false;
        this.aviso = 'Datos de cobro guardados.';
        this.cdr.detectChanges();
      },
      error: err => {
        this.guardando = false;
        this.error = err?.error?.message || 'No se pudieron guardar los datos.';
        this.cdr.detectChanges();
      }
    });
  }
}
