import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from 'src/enviroments/enviroment';
import { Persona } from './trabajo.service';

export interface Resena {
  id: number;
  autor: string;
  autorIniciales: string;
  oferta: string;
  puntuacion: number;
  comentario: string;
  fecha: string;
}

export interface ResumenCalificaciones {
  promedio: number;
  total: number;
  distribucion: number[];
  resenas: Resena[];
}

export interface ItemRanking {
  tipo: 'EMPLEADO' | 'EMPLEADOR';
  id: number;
  nombre: string;
  iniciales: string;
  tieneImagen: boolean;
  rubro: string | null;
  promedio: number;
  total: number;
}

export interface PorCalificar {
  idTrabajo: number;
  idPostulacion: number;
  titulo: string;
  contraparte: Persona;
}

export interface MisCalificaciones {
  promedio: number;
  total: number;
  porCalificar: PorCalificar[];
  recibidas: Resena[];
}

interface Respuesta<T> {
  message: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class CalificacionService {

  private readonly api = `${environment.apiUrl}calificaciones`;

  constructor(private http: HttpClient) {}

  calificar(idTrabajo: number, puntuacion: number, comentario: string): Observable<Resena> {
    return this.http.post<Respuesta<Resena>>(`${this.api}/trabajos/${idTrabajo}`, { puntuacion, comentario }).pipe(map(r => r.data));
  }

  mias(): Observable<MisCalificaciones> {
    return this.http.get<Respuesta<MisCalificaciones>>(`${this.api}/mias`).pipe(map(r => r.data));
  }

  ranking(tipo: 'EMPLEADOS' | 'EMPLEADORES', q: string, rubro: string, orden: string): Observable<ItemRanking[]> {
    let params = new HttpParams().set('tipo', tipo).set('orden', orden);
    if (q) params = params.set('q', q);
    if (rubro) params = params.set('rubro', rubro);
    return this.http.get<Respuesta<ItemRanking[]>>(`${this.api}/ranking`, { params }).pipe(map(r => r.data));
  }

  deEmpleado(idEmpleado: number): Observable<ResumenCalificaciones> {
    return this.http.get<Respuesta<ResumenCalificaciones>>(`${this.api}/empleados/${idEmpleado}`).pipe(map(r => r.data));
  }

  deEmpleador(idEmpleador: number): Observable<ResumenCalificaciones> {
    return this.http.get<Respuesta<ResumenCalificaciones>>(`${this.api}/empleadores/${idEmpleador}`).pipe(map(r => r.data));
  }
}
