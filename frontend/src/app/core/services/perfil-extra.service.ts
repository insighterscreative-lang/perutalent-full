import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from 'src/enviroments/enviroment';

export interface Experiencia {
  id: number;
  cargo: string;
  empresa: string;
  fechaInicio: string;
  fechaFin: string | null;
  actual: boolean;
  descripcion: string | null;
}

export interface Certificado {
  id: number;
  nombre: string;
  institucion: string;
  fechaEmision: string | null;
  enlaceVerificacion: string | null;
  tieneArchivo: boolean;
  archivoNombre: string | null;
  contentType: string | null;
}

export interface Pieza {
  id: number;
  titulo: string;
  descripcion: string | null;
  idCategoria: number | null;
  categoria: string | null;
  tipo: 'ARCHIVO' | 'ENLACE';
  enlace: string | null;
  plataforma: 'INSTAGRAM' | 'FACEBOOK' | 'DRIVE' | 'OTRO' | null;
  tieneArchivo: boolean;
  archivoNombre: string | null;
  contentType: string | null;
  idTrabajo: number | null;
  fecha: string;
  /** Portada (id 0) y demás imágenes o videos del carrusel. */
  medios: Medio[];
}

export interface Medio {
  id: number;
  nombre: string | null;
  contentType: string | null;
}

interface Respuesta<T> {
  message: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class PerfilExtraService {

  private readonly api = `${environment.apiUrl}perfil`;

  constructor(private http: HttpClient) {}

  experiencias(idEmpleado?: number): Observable<Experiencia[]> {
    const url = idEmpleado ? `${this.api}/empleados/${idEmpleado}/experiencias` : `${this.api}/experiencias`;
    return this.http.get<Respuesta<Experiencia[]>>(url).pipe(map(r => r.data));
  }

  guardarExperiencia(datos: Partial<Experiencia>, id?: number): Observable<Experiencia> {
    const peticion = id
      ? this.http.put<Respuesta<Experiencia>>(`${this.api}/experiencias/${id}`, datos)
      : this.http.post<Respuesta<Experiencia>>(`${this.api}/experiencias`, datos);
    return peticion.pipe(map(r => r.data));
  }

  eliminarExperiencia(id: number): Observable<unknown> {
    return this.http.delete(`${this.api}/experiencias/${id}`);
  }

  certificados(idEmpleado?: number): Observable<Certificado[]> {
    const url = idEmpleado ? `${this.api}/empleados/${idEmpleado}/certificados` : `${this.api}/certificados`;
    return this.http.get<Respuesta<Certificado[]>>(url).pipe(map(r => r.data));
  }

  guardarCertificado(datos: FormData, id?: number): Observable<Certificado> {
    const peticion = id
      ? this.http.put<Respuesta<Certificado>>(`${this.api}/certificados/${id}`, datos)
      : this.http.post<Respuesta<Certificado>>(`${this.api}/certificados`, datos);
    return peticion.pipe(map(r => r.data));
  }

  eliminarCertificado(id: number): Observable<unknown> {
    return this.http.delete(`${this.api}/certificados/${id}`);
  }

  portafolio(tipo?: 'empleados' | 'empleadores', id?: number): Observable<Pieza[]> {
    const url = tipo && id ? `${this.api}/${tipo}/${id}/portafolio` : `${this.api}/portafolio`;
    return this.http.get<Respuesta<Pieza[]>>(url).pipe(map(r => r.data));
  }

  guardarPieza(datos: FormData, id?: number): Observable<Pieza> {
    const peticion = id
      ? this.http.put<Respuesta<Pieza>>(`${this.api}/portafolio/${id}`, datos)
      : this.http.post<Respuesta<Pieza>>(`${this.api}/portafolio`, datos);
    return peticion.pipe(map(r => r.data));
  }

  piezaDesdeEntrega(idEntrega: number): Observable<Pieza> {
    return this.http.post<Respuesta<Pieza>>(`${this.api}/portafolio/desde-entrega/${idEntrega}`, {}).pipe(map(r => r.data));
  }

  eliminarPieza(id: number): Observable<unknown> {
    return this.http.delete(`${this.api}/portafolio/${id}`);
  }

  rutaCertificado(id: number): string {
    return `perfil/certificados/${id}/archivo`;
  }

  rutaPieza(id: number): string {
    return `perfil/portafolio/${id}/archivo`;
  }

  rutaMedio(idPieza: number, idMedio: number): string {
    return idMedio ? `perfil/portafolio/${idPieza}/medios/${idMedio}/archivo` : this.rutaPieza(idPieza);
  }

  agregarMedio(idPieza: number, archivo: File): Observable<Pieza> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post<Respuesta<Pieza>>(`${this.api}/portafolio/${idPieza}/medios`, datos).pipe(map(r => r.data));
  }

  quitarMedio(idPieza: number, idMedio: number): Observable<Pieza> {
    return this.http.delete<Respuesta<Pieza>>(`${this.api}/portafolio/${idPieza}/medios/${idMedio}`).pipe(map(r => r.data));
  }
}
