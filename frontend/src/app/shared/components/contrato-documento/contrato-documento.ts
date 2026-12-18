import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

import { Contrato } from 'src/app/core/services/contrato.service';
import { formatoMonto } from '../comunes/comunes';

export const ESTADOS_CONTRATO: Record<string, { texto: string; clase: string }> = {
  PROPUESTO: { texto: 'Por firmar', clase: 'warn' },
  ACEPTADO: { texto: 'Firmado', clase: 'ok' },
  RECHAZADO: { texto: 'Rechazado', clase: 'no' },
  CANCELADO: { texto: 'Cancelado', clase: 'priv' }
};

const MODALIDAD: Record<string, string> = { REMOTO: 'Remoto', PRESENCIAL: 'Presencial', HIBRIDO: 'Híbrido' };

@Component({
  selector: 'pt-contrato-documento',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './contrato-documento.html',
  styleUrl: './contrato-documento.scss'
})
export class ContratoDocumentoComponent {
  @Input({ required: true }) contrato!: Contrato;

  readonly monto = formatoMonto;
  readonly estados = ESTADOS_CONTRATO;

  get modalidad(): string {
    return MODALIDAD[this.contrato.modalidad] || this.contrato.modalidad;
  }

  get entregables(): string[] {
    return (this.contrato.entregables || '').split('\n').map(x => x.replace(/^[-•*\d.)\s]+/, '').trim()).filter(Boolean);
  }
}
