import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject, filter } from 'rxjs';
import { environment } from 'src/enviroments/enviroment';
import { TrabajoService } from './trabajo.service';

export interface EventoChat {
  tipo: 'mensaje' | 'leido' | 'escribiendo' | 'conectado';
  idPostulacion?: number;
  idMensaje?: number;
}

/** Conexión en vivo con el servidor para recibir mensajes al instante. */
@Injectable({ providedIn: 'root' })
export class ChatEnVivoService {

  private readonly api = `${environment.apiUrl}trabajos`;
  private fuente: EventSource | null = null;
  private reintento: ReturnType<typeof setTimeout> | null = null;
  private espera = 2000;
  private activo = false;
  private ultimoEscribiendo = 0;
  private readonly eventos$ = new Subject<EventoChat>();

  conectado = false;

  constructor(private http: HttpClient, private trabajos: TrabajoService) {}

  eventos(tipo?: EventoChat['tipo']): Observable<EventoChat> {
    return tipo ? this.eventos$.pipe(filter(e => e.tipo === tipo)) : this.eventos$.asObservable();
  }

  iniciar(): void {
    if (this.activo || !localStorage.getItem('token') || typeof EventSource === 'undefined') return;
    this.activo = true;
    document.addEventListener('visibilitychange', this.alCambiarVisibilidad);
    this.abrir();
  }

  detener(): void {
    this.activo = false;
    document.removeEventListener('visibilitychange', this.alCambiarVisibilidad);
    this.cerrarFuente();
    if (this.reintento) clearTimeout(this.reintento);
    this.reintento = null;
  }

  /** Avisa al otro que estás escribiendo (como máximo cada 3 segundos). */
  escribiendo(idPostulacion: number): void {
    const ahora = Date.now();
    if (ahora - this.ultimoEscribiendo < 3000) return;
    this.ultimoEscribiendo = ahora;
    this.http.post(`${this.api}/postulaciones/${idPostulacion}/escribiendo`, {}).subscribe({ error: () => {} });
  }

  private abrir(): void {
    if (!this.activo || this.fuente) return;
    if (!localStorage.getItem('token')) {
      this.detener();
      return;
    }
    this.http.post<{ data: string }>(`${this.api}/en-vivo/ticket`, {}).subscribe({
      next: r => {
        if (!this.activo || this.fuente) return;
        const fuente = new EventSource(`${this.api}/en-vivo?ticket=${encodeURIComponent(r.data)}`);
        this.fuente = fuente;
        const escuchar = (tipo: EventoChat['tipo']) => fuente.addEventListener(tipo, (e: MessageEvent) => {
          let datos: Partial<EventoChat> = {};
          try { datos = JSON.parse(e.data || '{}'); } catch { /* sin datos */ }
          this.alRecibir({ ...datos, tipo });
        });
        (['mensaje', 'leido', 'escribiendo', 'conectado'] as const).forEach(escuchar);
        fuente.onerror = () => {
          // El ticket es de un solo uso: si se corta, se pide otro.
          this.cerrarFuente();
          this.programarReintento();
        };
      },
      error: () => this.programarReintento()
    });
  }

  private alRecibir(e: EventoChat): void {
    if (e.tipo === 'conectado') {
      this.conectado = true;
      this.espera = 2000;
    }
    if (e.tipo === 'mensaje') {
      this.trabajos.actualizarNoLeidos();
    }
    this.eventos$.next(e);
  }

  private programarReintento(): void {
    if (!this.activo || this.reintento) return;
    this.reintento = setTimeout(() => {
      this.reintento = null;
      this.abrir();
    }, this.espera);
    this.espera = Math.min(this.espera * 2, 30000);
  }

  private cerrarFuente(): void {
    this.conectado = false;
    this.fuente?.close();
    this.fuente = null;
  }

  private alCambiarVisibilidad = (): void => {
    if (document.visibilityState === 'visible' && this.activo && !this.fuente) {
      this.espera = 2000;
      if (this.reintento) clearTimeout(this.reintento);
      this.reintento = null;
      this.abrir();
    }
  };
}
