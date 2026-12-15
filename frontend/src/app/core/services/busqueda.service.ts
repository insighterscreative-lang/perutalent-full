import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from 'src/enviroments/enviroment';

export interface PerfilEncontrado {
  tipo: 'EMPLEADO' | 'EMPLEADOR';
  id: number;
  nombre: string;
  iniciales: string;
  tieneImagen: boolean;
  subtitulo: string;
  descripcion: string;
  categorias: string[];
  promedio: number | null;
  calificaciones: number;
}

@Injectable({
  providedIn: 'root'
})
export class BusquedaService {

  private apiUrl = `${environment.apiUrl}buscar`;

  constructor(private http: HttpClient) {}

  freelancers(q: string): Observable<PerfilEncontrado[]> {
    return this.http.get<{ data: PerfilEncontrado[] }>(`${this.apiUrl}/empleados`, { params: new HttpParams().set('q', q) })
      .pipe(map(r => r.data || []));
  }

  empresas(q: string): Observable<PerfilEncontrado[]> {
    return this.http.get<{ data: PerfilEncontrado[] }>(`${this.apiUrl}/empleadores`, { params: new HttpParams().set('q', q) })
      .pipe(map(r => r.data || []));
  }
}
