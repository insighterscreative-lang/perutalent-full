import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { Contrato, ContratoService } from 'src/app/core/services/contrato.service';
import { ContratoDocumentoComponent } from 'src/app/shared/components/contrato-documento/contrato-documento';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

@Component({
  selector: 'app-contrato',
  standalone: true,
  imports: [CommonModule, TopbarComponent, ContratoDocumentoComponent],
  templateUrl: './contrato.html',
  styleUrl: './contrato.scss'
})
export class ContratoComponent implements OnInit {

  contrato: Contrato | null = null;
  cargando = true;
  error = '';

  constructor(private route: ActivatedRoute, private contratos: ContratoService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    const imprimir = this.route.snapshot.queryParamMap.get('imprimir') === '1';
    this.contratos.ver(id).subscribe({
      next: c => {
        this.contrato = c;
        this.cargando = false;
        this.cdr.detectChanges();
        if (imprimir) setTimeout(() => window.print(), 400);
      },
      error: err => {
        this.cargando = false;
        this.error = err?.error?.message || 'No se pudo abrir el contrato.';
        this.cdr.detectChanges();
      }
    });
  }

  imprimir(): void {
    window.print();
  }
}
