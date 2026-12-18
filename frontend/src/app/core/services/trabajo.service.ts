import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from 'src/enviroments/enviroment';

export interface Persona {
  tipo: 'EMPLEADO' | 'EMPLEADOR';
  id: number;
  nombre: string;
  iniciales: string;
  tieneImagen: boolean;
}

export interface ItemBandeja {
  idPostulacion: number;
  idTrabajo: number | null;
  titulo: string;
  contraparte: Persona;
  estado: string;
  ultimoMensaje: string | null;
  fechaUltimo: string | null;
  noLeidos: number;
}

export interface OfertaResumen {
  idOferta: number;
  titulo: string;
  descripcion: string;
  tareasEspecificas: string;
  categoria: string | null;
  modalidad: string | null;
  distrito: string | null;
  monto: number;
  duracion: string | null;
  experiencia: string | null;
  fechaPublicacion: string | null;
  fechaTerminoPostulacion: string | null;
  estadoOferta: string;
  habilidades: string[];
  empresa: Persona;
}

export interface Tarea {
  id: number | null;
  texto: string;
  hecha: boolean;
}

export interface ArchivoTrabajo {
  id: number;
  nombre: string;
  contentType: string | null;
  tamano: number | null;
  fecha: string;
  autor: string;
  mio: boolean;
}

export interface Entrega {
  id: number;
  descripcion: string;
  estado: 'ENVIADA' | 'CAMBIOS_SOLICITADOS' | 'APROBADA';
  comentario: string | null;
  fecha: string;
  fechaRevision: string | null;
  archivos: ArchivoTrabajo[];
}

export interface PagoTrabajo {
  id: number;
  idTrabajo: number;
  idPostulacion: number;
  titulo: string;
  contraparte: string;
  monto: number;
  estado: 'PENDIENTE_PAGO' | 'RETENIDO' | 'POR_LIBERAR' | 'LIBERADO';
  fechaRegistro: string;
  fechaLiberacion: string | null;
  montoTotal: number | null;
  comision: number | null;
  comisionPct: number | null;
}

export const ESTADOS_PAGO: Record<string, { texto: string; clase: string }> = {
  PENDIENTE_PAGO: { texto: 'Esperando pago', clase: 'warn' },
  RETENIDO: { texto: 'Guardado en Pacta', clase: 'warn' },
  POR_LIBERAR: { texto: 'Por transferir', clase: 'warn' },
  LIBERADO: { texto: 'Transferido', clase: 'ok' }
};

export interface Actividad {
  descripcion: string;
  autor: string;
  fecha: string;
}

export interface DetalleTrabajo {
  idPostulacion: number;
  idTrabajo: number | null;
  rol: 'EMPLEADO' | 'EMPLEADOR';
  estado: string;
  oferta: OfertaResumen;
  contraparte: Persona;
  empleado: Persona;
  fechaInicio: string | null;
  fechaFin: string | null;
  tareas: Tarea[];
  entregas: Entrega[];
  archivos: ArchivoTrabajo[];
  pago: PagoTrabajo | null;
  actividad: Actividad[];
  puedeCalificar: boolean;
  yaCalifico: boolean;
  estadoContrato: string | null;
}

export interface Mensaje {
  id: number;
  texto: string | null;
  mio: boolean;
  autor: string;
  fecha: string;
  idArchivo: number | null;
  archivoNombre: string | null;
  archivoTamano: number | null;
}

export interface ResumenPagos {
  pendiente: number;
  liberado: number;
  total: number;
  pagos: PagoTrabajo[];
}

interface Respuesta<T> {
  message: string;
  data: T;
}

export const ESTADOS_TRABAJO: Record<string, { texto: string; clase: string }> = {
  PRESELECCIONADO: { texto: 'Preseleccionado', clase: '' },
  PENDIENTE_PAGO: { texto: 'Esperando pago', clase: 'warn' },
  EN_CURSO: { texto: 'En curso', clase: 'ok' },
  EN_REVISION: { texto: 'En revisión', clase: 'warn' },
  CAMBIOS_SOLICITADOS: { texto: 'Cambios pedidos', clase: 'no' },
  FINALIZADO: { texto: 'Finalizado', clase: 'priv' }
};

@Injectable({ providedIn: 'root' })
export class TrabajoService {

  private readonly api = `${environment.apiUrl}trabajos`;

  readonly noLeidos = signal(0);

  constructor(private http: HttpClient) {}

  bandeja(): Observable<ItemBandeja[]> {
    return this.http.get<Respuesta<ItemBandeja[]>>(this.api).pipe(map(r => r.data));
  }

  actualizarNoLeidos(): void {
    this.http.get<Respuesta<number>>(`${this.api}/no-leidos`).subscribe({
      next: r => this.noLeidos.set(r.data || 0),
      error: () => this.noLeidos.set(0)
    });
  }

  detalle(idPostulacion: number): Observable<DetalleTrabajo> {
    return this.http.get<Respuesta<DetalleTrabajo>>(`${this.api}/postulaciones/${idPostulacion}`).pipe(map(r => r.data));
  }

  contratar(idPostulacion: number): Observable<DetalleTrabajo> {
    return this.http.put<Respuesta<DetalleTrabajo>>(`${this.api}/postulaciones/${idPostulacion}/contratar`, {}).pipe(map(r => r.data));
  }

  mensajes(idPostulacion: number): Observable<Mensaje[]> {
    return this.http.get<Respuesta<Mensaje[]>>(`${this.api}/postulaciones/${idPostulacion}/mensajes`).pipe(
      map(r => r.data),
      tap(() => this.actualizarNoLeidos())
    );
  }

  enviarMensaje(idPostulacion: number, texto: string, archivo?: File | null): Observable<Mensaje> {
    const datos = new FormData();
    if (texto) datos.append('texto', texto);
    if (archivo) datos.append('archivo', archivo);
    return this.http.post<Respuesta<Mensaje>>(`${this.api}/postulaciones/${idPostulacion}/mensajes`, datos).pipe(map(r => r.data));
  }

  agregarTarea(idTrabajo: number, texto: string): Observable<Tarea> {
    return this.http.post<Respuesta<Tarea>>(`${this.api}/${idTrabajo}/tareas`, { texto }).pipe(map(r => r.data));
  }

  marcarTarea(idTarea: number, hecha: boolean): Observable<Tarea> {
    return this.http.patch<Respuesta<Tarea>>(`${this.api}/tareas/${idTarea}`, { hecha }).pipe(map(r => r.data));
  }

  entregar(idTrabajo: number, descripcion: string, archivos: File[]): Observable<DetalleTrabajo> {
    const datos = new FormData();
    datos.append('descripcion', descripcion);
    archivos.forEach(a => datos.append('archivos', a));
    return this.http.post<Respuesta<DetalleTrabajo>>(`${this.api}/${idTrabajo}/entregas`, datos).pipe(map(r => r.data));
  }

  aprobar(idEntrega: number): Observable<DetalleTrabajo> {
    return this.http.put<Respuesta<DetalleTrabajo>>(`${this.api}/entregas/${idEntrega}/aprobar`, {}).pipe(map(r => r.data));
  }

  pedirCambios(idEntrega: number, comentario: string): Observable<DetalleTrabajo> {
    return this.http.put<Respuesta<DetalleTrabajo>>(`${this.api}/entregas/${idEntrega}/cambios`, { comentario }).pipe(map(r => r.data));
  }

  subirArchivo(idTrabajo: number, archivo: File): Observable<ArchivoTrabajo> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post<Respuesta<ArchivoTrabajo>>(`${this.api}/${idTrabajo}/archivos`, datos).pipe(map(r => r.data));
  }

  pagos(): Observable<ResumenPagos> {
    return this.http.get<Respuesta<ResumenPagos>>(`${this.api}/pagos`).pipe(map(r => r.data));
  }

  rutaArchivo(idArchivo: number): string {
    return `trabajos/archivos/${idArchivo}`;
  }

  rutaArchivoMensaje(idMensaje: number): string {
    return `trabajos/mensajes/${idMensaje}/archivo`;
  }
}
