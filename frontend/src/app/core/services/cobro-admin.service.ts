import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from 'src/enviroments/enviroment';

export interface DatosCobro {
  metodo: 'BANCO' | 'YAPE' | 'PLIN';
  banco: string | null;
  numero: string;
  cci: string | null;
  titular: string;
  documentoTitular: string | null;
}

export interface PagoAdmin {
  id: number;
  trabajo: string;
  negocio: string;
  freelancer: string;
  freelancerEmail: string;
  monto: number;
  comision: number | null;
  montoFreelancer: number;
  estado: string;
  fechaPago: string | null;
  fechaAprobacion: string | null;
  fechaTransferencia: string | null;
  referencia: string | null;
  cargo: string | null;
  datosCobro: DatosCobro | null;
}

export interface CuentaSuspendida {
  id: number;
  email: string;
  intentos: { fecha: string; lugar: string; motivo: string; texto: string }[];
}

export interface PanelAdmin {
  porTransferir: number;
  comisiones: number;
  pagos: PagoAdmin[];
  suspendidos: CuentaSuspendida[];
}

interface Respuesta<T> { message: string; data: T; }

@Injectable({ providedIn: 'root' })
export class CobroAdminService {

  private readonly api = environment.apiUrl;

  constructor(private http: HttpClient) {}

  misDatos(): Observable<DatosCobro | null> {
    return this.http.get<Respuesta<DatosCobro | null>>(`${this.api}cobros/mis-datos`).pipe(map(r => r.data));
  }

  guardar(d: Partial<DatosCobro>): Observable<DatosCobro> {
    return this.http.put<Respuesta<DatosCobro>>(`${this.api}cobros/mis-datos`, d).pipe(map(r => r.data));
  }

  esAdmin(): Observable<boolean> {
    return this.http.get<Respuesta<boolean>>(`${this.api}admin/acceso`).pipe(map(r => r.data));
  }

  panel(): Observable<PanelAdmin> {
    return this.http.get<Respuesta<PanelAdmin>>(`${this.api}admin/panel`).pipe(map(r => r.data));
  }

  marcarTransferido(id: number, referencia: string): Observable<PagoAdmin> {
    return this.http.put<Respuesta<PagoAdmin>>(`${this.api}admin/pagos/${id}/transferido`, { referencia }).pipe(map(r => r.data));
  }

  reactivar(idCuenta: number): Observable<void> {
    return this.http.put<Respuesta<void>>(`${this.api}admin/usuarios/${idCuenta}/reactivar`, {}).pipe(map(() => undefined));
  }
}
