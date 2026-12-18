import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from 'src/enviroments/enviroment';

export interface Contrato {
  id: number;
  codigo: string;
  estado: 'PROPUESTO' | 'ACEPTADO' | 'RECHAZADO' | 'CANCELADO';
  rol: 'EMPLEADO' | 'EMPLEADOR';
  idPostulacion: number;
  tituloOferta: string;
  empresa: string;
  empresaRazonSocial: string;
  empresaDocumento: string;
  freelancer: string;
  freelancerDocumento: string | null;
  monto: number;
  comisionPct: number;
  comision: number;
  montoFreelancer: number;
  fechaInicio: string;
  fechaFin: string;
  entregables: string;
  modalidad: 'REMOTO' | 'PRESENCIAL' | 'HIBRIDO';
  direccion: string | null;
  referencia: string | null;
  fechaPropuesta: string;
  fechaFirmaFreelancer: string | null;
  motivoRechazo: string | null;
  versionTerminos: string;
  clausulas: string[];
  estadoPago: string | null;
  pagoSimulado: boolean;
}

export interface PropuestaContrato {
  monto: number | null;
  fechaInicio: string;
  fechaFin: string;
  entregables: string;
  modalidad: string;
  direccion: string;
  referencia: string;
  aceptaTerminos: boolean;
}

export interface Comision {
  monto: number;
  porcentaje: number;
  comision: number;
  montoFreelancer: number;
}

interface Respuesta<T> { message: string; data: T; }

/** Comisión por tramos, igual que en el servidor: hasta S/500 15%, hasta S/2000 10%, más 5%. */
export function calcularComision(monto: number): Comision {
  const m = Math.round((monto || 0) * 100) / 100;
  const porcentaje = m <= 500 ? 15 : m <= 2000 ? 10 : 5;
  const comision = Math.round(m * porcentaje) / 100;
  return { monto: m, porcentaje, comision, montoFreelancer: Math.round((m - comision) * 100) / 100 };
}

export const MODALIDADES_CONTRATO: { id: string; nombre: string }[] = [
  { id: 'REMOTO', nombre: 'Remoto' },
  { id: 'PRESENCIAL', nombre: 'Presencial' },
  { id: 'HIBRIDO', nombre: 'Híbrido' }
];

@Injectable({ providedIn: 'root' })
export class ContratoService {

  private readonly api = `${environment.apiUrl}contratos`;

  constructor(private http: HttpClient) {}

  actual(idPostulacion: number): Observable<Contrato | null> {
    return this.http.get<Respuesta<Contrato | null>>(`${this.api}/postulaciones/${idPostulacion}`).pipe(map(r => r.data));
  }

  ver(id: number): Observable<Contrato> {
    return this.http.get<Respuesta<Contrato>>(`${this.api}/${id}`).pipe(map(r => r.data));
  }

  proponer(idPostulacion: number, p: PropuestaContrato): Observable<Contrato> {
    return this.http.post<Respuesta<Contrato>>(`${this.api}/postulaciones/${idPostulacion}`, p).pipe(map(r => r.data));
  }

  aceptar(id: number): Observable<Contrato> {
    return this.http.put<Respuesta<Contrato>>(`${this.api}/${id}/aceptar`, { aceptaTerminos: true }).pipe(map(r => r.data));
  }

  rechazar(id: number, motivo: string): Observable<Contrato> {
    return this.http.put<Respuesta<Contrato>>(`${this.api}/${id}/rechazar`, { motivo }).pipe(map(r => r.data));
  }

  cancelar(id: number): Observable<Contrato> {
    return this.http.put<Respuesta<Contrato>>(`${this.api}/${id}/cancelar`, {}).pipe(map(r => r.data));
  }

  pagar(id: number, tokenId: string | null): Observable<Contrato> {
    return this.http.post<Respuesta<Contrato>>(`${this.api}/${id}/pagar`, { tokenId }).pipe(map(r => r.data));
  }

  comision(monto: number): Observable<Comision> {
    return this.http.get<Respuesta<Comision>>(`${this.api}/comision`, { params: new HttpParams().set('monto', monto) }).pipe(map(r => r.data));
  }
}
