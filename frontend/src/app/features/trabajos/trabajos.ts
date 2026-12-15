import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, interval } from 'rxjs';

import { ArchivoService } from 'src/app/core/services/archivo.service';
import { CalificacionService } from 'src/app/core/services/calificacion.service';
import { PerfilExtraService } from 'src/app/core/services/perfil-extra.service';
import {
  ArchivoTrabajo,
  DetalleTrabajo,
  ESTADOS_TRABAJO,
  Entrega,
  ItemBandeja,
  Mensaje,
  Tarea,
  TrabajoService
} from 'src/app/core/services/trabajo.service';
import {
  AvatarComponent,
  bloquearScroll,
  formatoFecha,
  formatoHora,
  formatoMonto,
  formatoTamano
} from 'src/app/shared/components/comunes/comunes';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

type Pestana = 'resumen' | 'chat' | 'entregas' | 'archivos' | 'pagos' | 'actividad';
type Modal = '' | 'entregar' | 'cambios' | 'calificar' | 'comprobante' | 'contratar';

const PESTANAS: { id: Pestana; nombre: string }[] = [
  { id: 'resumen', nombre: 'Resumen' },
  { id: 'chat', nombre: 'Chat' },
  { id: 'entregas', nombre: 'Entregas' },
  { id: 'archivos', nombre: 'Archivos' },
  { id: 'pagos', nombre: 'Pagos' },
  { id: 'actividad', nombre: 'Actividad' }
];

@Component({
  selector: 'app-trabajos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TopbarComponent, AvatarComponent],
  templateUrl: './trabajos.html',
  styleUrl: './trabajos.scss'
})
export class TrabajosComponent implements OnInit, OnDestroy {

  @ViewChild('listaMensajes') listaMensajes?: ElementRef<HTMLElement>;

  bandeja: ItemBandeja[] = [];
  busqueda = '';
  cargandoBandeja = true;
  errorBandeja = '';

  idSeleccionado: number | null = null;
  detalle: DetalleTrabajo | null = null;
  cargandoDetalle = false;
  errorDetalle = '';

  pestana: Pestana = 'resumen';
  mensajes: Mensaje[] = [];
  textoMensaje = '';
  archivoMensaje: File | null = null;
  enviando = false;

  modal: Modal = '';
  descripcionEntrega = '';
  archivosEntrega: File[] = [];
  entregaRevisada: Entrega | null = null;
  comentarioCambios = '';
  puntuacion = 0;
  comentarioCalificacion = '';
  procesando = false;
  errorModal = '';
  aviso = '';
  nuevaTarea = '';

  readonly estados = ESTADOS_TRABAJO;
  readonly monto = formatoMonto;
  readonly fecha = formatoFecha;
  readonly hora = formatoHora;
  readonly tamano = formatoTamano;

  private subs = new Subscription();
  private sondeo?: Subscription;

  constructor(
    private trabajos: TrabajoService,
    private calificaciones: CalificacionService,
    private perfilExtra: PerfilExtraService,
    private archivos: ArchivoService,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.subs.add(this.route.paramMap.subscribe(params => {
      const id = Number(params.get('idPostulacion'));
      const tab = this.route.snapshot.queryParamMap.get('tab') as Pestana | null;
      if (tab && PESTANAS.some(p => p.id === tab)) {
        this.pestana = tab;
      }
      this.cargarBandeja(id || null);
    }));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.sondeo?.unsubscribe();
    bloquearScroll(false);
  }

  get esEmpleado(): boolean {
    return this.detalle ? this.detalle.rol === 'EMPLEADO' : true;
  }

  get pestanas(): { id: Pestana; nombre: string }[] {
    if (!this.detalle?.idTrabajo) {
      return PESTANAS.filter(p => p.id === 'resumen' || p.id === 'chat');
    }
    return PESTANAS;
  }

  get grupos(): { titulo: string; items: ItemBandeja[] }[] {
    const q = this.busqueda.trim().toLowerCase();
    const lista = this.bandeja.filter(i => !q
      || i.titulo.toLowerCase().includes(q)
      || i.contraparte.nombre.toLowerCase().includes(q));
    const activos = lista.filter(i => i.idTrabajo && i.estado !== 'FINALIZADO');
    const previos = lista.filter(i => !i.idTrabajo);
    const finalizados = lista.filter(i => i.estado === 'FINALIZADO');
    const esEmpleado = this.bandeja.length ? this.rolBandeja === 'EMPLEADO' : true;
    return [
      { titulo: 'Trabajos activos', items: activos },
      { titulo: esEmpleado ? 'Postulaciones' : 'Postulantes', items: previos },
      { titulo: 'Finalizados', items: finalizados }
    ].filter(g => g.items.length);
  }

  get rolBandeja(): 'EMPLEADO' | 'EMPLEADOR' {
    const primero = this.bandeja[0];
    return primero && primero.contraparte.tipo === 'EMPLEADO' ? 'EMPLEADOR' : 'EMPLEADO';
  }

  get pasos(): { nombre: string; estado: 'hecho' | 'actual' | 'pendiente' }[] {
    const orden = ['EN_CURSO', 'EN_REVISION', 'FINALIZADO'];
    const e = this.detalle?.estado || 'PRESELECCIONADO';
    let indice = e === 'PRESELECCIONADO' ? -1 : e === 'CAMBIOS_SOLICITADOS' ? 0 : orden.indexOf(e);
    const nombres = ['Contratado', 'En progreso', 'Entregado', 'Completado'];
    return nombres.map((nombre, i) => {
      const actual = indice + 1;
      if (e === 'FINALIZADO') return { nombre, estado: 'hecho' as const };
      return { nombre, estado: i < actual ? 'hecho' : i === actual ? 'actual' : 'pendiente' };
    });
  }

  get tareasHechas(): number {
    return (this.detalle?.tareas || []).filter(t => t.hecha).length;
  }

  get puedeEntregar(): boolean {
    return !!this.detalle?.idTrabajo && this.esEmpleado
      && (this.detalle.estado === 'EN_CURSO' || this.detalle.estado === 'CAMBIOS_SOLICITADOS');
  }

  get entregaPendiente(): Entrega | null {
    return this.detalle?.entregas.find(e => e.estado === 'ENVIADA') || null;
  }

  get abierto(): boolean {
    return !!this.detalle?.idTrabajo && this.detalle.estado !== 'FINALIZADO';
  }

  cargarBandeja(idPreferido: number | null): void {
    this.cargandoBandeja = true;
    this.trabajos.bandeja().subscribe({
      next: lista => {
        this.bandeja = lista;
        this.cargandoBandeja = false;
        this.errorBandeja = '';
        const id = idPreferido && lista.some(i => i.idPostulacion === idPreferido)
          ? idPreferido
          : (window.innerWidth > 900 && lista.length ? lista[0].idPostulacion : null);
        if (id) {
          this.abrir(id, false);
        }
        this.cdr.detectChanges();
      },
      error: err => {
        this.cargandoBandeja = false;
        this.errorBandeja = err?.error?.message || 'No se pudieron cargar tus trabajos.';
        this.cdr.detectChanges();
      }
    });
  }

  abrir(idPostulacion: number, navegar = true): void {
    if (navegar) {
      this.router.navigate(['/trabajos', idPostulacion], { replaceUrl: true });
      return;
    }
    if (this.idSeleccionado !== idPostulacion) {
      this.mensajes = [];
    }
    this.idSeleccionado = idPostulacion;
    this.cargarDetalle();
  }

  volverALista(): void {
    this.idSeleccionado = null;
    this.detalle = null;
    this.sondeo?.unsubscribe();
    this.router.navigate(['/trabajos'], { replaceUrl: true });
  }

  cargarDetalle(): void {
    if (!this.idSeleccionado) return;
    this.cargandoDetalle = !this.detalle || this.detalle.idPostulacion !== this.idSeleccionado;
    this.errorDetalle = '';
    this.trabajos.detalle(this.idSeleccionado).subscribe({
      next: d => {
        this.detalle = d;
        this.cargandoDetalle = false;
        if (!this.pestanas.some(p => p.id === this.pestana)) {
          this.pestana = 'resumen';
        }
        this.alCambiarPestana();
        this.cdr.detectChanges();
      },
      error: err => {
        this.cargandoDetalle = false;
        this.errorDetalle = err?.error?.message || 'No se pudo abrir este trabajo.';
        this.cdr.detectChanges();
      }
    });
  }

  elegirPestana(id: Pestana): void {
    this.pestana = id;
    this.alCambiarPestana();
  }

  private alCambiarPestana(): void {
    this.sondeo?.unsubscribe();
    if (this.pestana === 'chat') {
      this.cargarMensajes(true);
      this.sondeo = interval(10000).subscribe(() => this.cargarMensajes(false));
    }
  }

  cargarMensajes(bajar: boolean): void {
    if (!this.idSeleccionado) return;
    const id = this.idSeleccionado;
    this.trabajos.mensajes(id).subscribe({
      next: lista => {
        if (id !== this.idSeleccionado) return;
        const nuevos = lista.length !== this.mensajes.length;
        this.mensajes = lista;
        const item = this.bandeja.find(i => i.idPostulacion === id);
        if (item) item.noLeidos = 0;
        this.cdr.detectChanges();
        if (bajar || nuevos) this.bajarChat();
      }
    });
  }

  private bajarChat(): void {
    setTimeout(() => {
      const el = this.listaMensajes?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  elegirArchivoMensaje(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.archivoMensaje = input.files?.[0] || null;
    input.value = '';
  }

  enviarMensaje(): void {
    if (!this.idSeleccionado || this.enviando) return;
    const texto = this.textoMensaje.trim();
    if (!texto && !this.archivoMensaje) return;
    this.enviando = true;
    this.trabajos.enviarMensaje(this.idSeleccionado, texto, this.archivoMensaje).subscribe({
      next: m => {
        this.mensajes = [...this.mensajes, m];
        this.textoMensaje = '';
        this.archivoMensaje = null;
        this.enviando = false;
        const item = this.bandeja.find(i => i.idPostulacion === this.idSeleccionado);
        if (item) {
          item.ultimoMensaje = m.texto || ('Archivo: ' + m.archivoNombre);
          item.fechaUltimo = m.fecha;
        }
        this.cdr.detectChanges();
        this.bajarChat();
      },
      error: err => {
        this.enviando = false;
        this.aviso = '';
        this.errorDetalle = err?.error?.message || 'No se pudo enviar el mensaje.';
        this.cdr.detectChanges();
      }
    });
  }

  teclaMensaje(evento: KeyboardEvent): void {
    if (evento.key === 'Enter' && !evento.shiftKey) {
      evento.preventDefault();
      this.enviarMensaje();
    }
  }

  abrirArchivoMensaje(m: Mensaje): void {
    if (m.idArchivo) this.archivos.abrir(this.trabajos.rutaArchivoMensaje(m.idArchivo), m.archivoNombre || undefined);
  }

  abrirArchivo(a: ArchivoTrabajo): void {
    this.archivos.abrir(this.trabajos.rutaArchivo(a.id), a.nombre);
  }

  extension(nombre: string | null): string {
    const n = (nombre || '').split('.').pop() || '';
    return n.slice(0, 4).toUpperCase() || 'DOC';
  }

  marcarTarea(t: Tarea): void {
    if (!t.id || !this.abierto) return;
    const valor = !t.hecha;
    t.hecha = valor;
    this.trabajos.marcarTarea(t.id, valor).subscribe({
      error: () => { t.hecha = !valor; this.cdr.detectChanges(); }
    });
  }

  agregarTarea(): void {
    const texto = this.nuevaTarea.trim();
    if (!texto || !this.detalle?.idTrabajo) return;
    this.trabajos.agregarTarea(this.detalle.idTrabajo, texto).subscribe({
      next: t => {
        this.detalle?.tareas.push(t);
        this.nuevaTarea = '';
        this.cdr.detectChanges();
      }
    });
  }

  subirArchivo(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo || !this.detalle?.idTrabajo) return;
    this.procesando = true;
    this.trabajos.subirArchivo(this.detalle.idTrabajo, archivo).subscribe({
      next: () => { this.procesando = false; this.cargarDetalle(); },
      error: err => {
        this.procesando = false;
        this.errorDetalle = err?.error?.message || 'No se pudo subir el archivo.';
        this.cdr.detectChanges();
      }
    });
  }

  abrirModal(m: Modal, entrega?: Entrega): void {
    this.modal = m;
    this.errorModal = '';
    this.entregaRevisada = entrega || null;
    if (m === 'entregar') { this.descripcionEntrega = ''; this.archivosEntrega = []; }
    if (m === 'cambios') { this.comentarioCambios = ''; }
    if (m === 'calificar') { this.puntuacion = 0; this.comentarioCalificacion = ''; }
    bloquearScroll(true);
  }

  cerrarModal(): void {
    this.modal = '';
    this.procesando = false;
    bloquearScroll(false);
  }

  elegirArchivosEntrega(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.archivosEntrega = [...this.archivosEntrega, ...Array.from(input.files || [])].slice(0, 5);
    input.value = '';
  }

  quitarArchivoEntrega(i: number): void {
    this.archivosEntrega.splice(i, 1);
  }

  confirmarEntrega(): void {
    if (!this.detalle?.idTrabajo) return;
    if (!this.descripcionEntrega.trim()) {
      this.errorModal = 'Describe lo que estás entregando.';
      return;
    }
    this.ejecutar(this.trabajos.entregar(this.detalle.idTrabajo, this.descripcionEntrega.trim(), this.archivosEntrega), 'Entrega enviada. La empresa la revisará.', 'entregas');
  }

  confirmarCambios(): void {
    if (!this.entregaRevisada) return;
    if (!this.comentarioCambios.trim()) {
      this.errorModal = 'Indica qué cambios necesitas.';
      return;
    }
    this.ejecutar(this.trabajos.pedirCambios(this.entregaRevisada.id, this.comentarioCambios.trim()), 'Pediste cambios en la entrega.', 'entregas');
  }

  aprobar(entrega: Entrega): void {
    this.procesando = true;
    this.ejecutar(this.trabajos.aprobar(entrega.id), 'Entrega aprobada y pago liberado.', 'resumen');
  }

  contratar(): void {
    if (!this.detalle) return;
    this.ejecutar(this.trabajos.contratar(this.detalle.idPostulacion), 'Contratación registrada. Ya pueden trabajar desde aquí.', 'resumen', true);
  }

  private ejecutar(obs: ReturnType<TrabajoService['aprobar']>, aviso: string, pestana: Pestana, recargarBandeja = false): void {
    this.procesando = true;
    this.errorModal = '';
    obs.subscribe({
      next: d => {
        this.detalle = d;
        this.aviso = aviso;
        this.pestana = pestana;
        this.cerrarModal();
        this.actualizarItem(d);
        if (recargarBandeja) this.cargarBandeja(d.idPostulacion);
        this.cdr.detectChanges();
        setTimeout(() => { this.aviso = ''; this.cdr.detectChanges(); }, 4000);
      },
      error: err => {
        this.procesando = false;
        const mensaje = err?.error?.message || 'No se pudo completar la acción.';
        if (this.modal) this.errorModal = mensaje; else this.errorDetalle = mensaje;
        this.cdr.detectChanges();
      }
    });
  }

  private actualizarItem(d: DetalleTrabajo): void {
    const item = this.bandeja.find(i => i.idPostulacion === d.idPostulacion);
    if (item) {
      item.estado = d.estado;
      item.idTrabajo = d.idTrabajo;
    }
  }

  confirmarCalificacion(): void {
    if (!this.detalle?.idTrabajo) return;
    if (!this.puntuacion) {
      this.errorModal = 'Elige de 1 a 5 estrellas.';
      return;
    }
    if (this.comentarioCalificacion.trim().length < 5) {
      this.errorModal = 'Escribe un comentario de al menos 5 caracteres.';
      return;
    }
    this.procesando = true;
    this.calificaciones.calificar(this.detalle.idTrabajo, this.puntuacion, this.comentarioCalificacion.trim()).subscribe({
      next: () => {
        this.cerrarModal();
        this.aviso = 'Gracias por tu calificación.';
        this.cargarDetalle();
      },
      error: err => {
        this.procesando = false;
        this.errorModal = err?.error?.message || 'No se pudo enviar la calificación.';
        this.cdr.detectChanges();
      }
    });
  }

  agregarAlPortafolio(entrega: Entrega): void {
    this.perfilExtra.piezaDesdeEntrega(entrega.id).subscribe({
      next: () => {
        this.aviso = 'Agregado a tu portafolio.';
        this.cdr.detectChanges();
        setTimeout(() => { this.aviso = ''; this.cdr.detectChanges(); }, 4000);
      },
      error: err => {
        this.errorDetalle = err?.error?.message || 'No se pudo agregar al portafolio.';
        this.cdr.detectChanges();
      }
    });
  }

  verContraparte(): void {
    const c = this.detalle?.contraparte;
    if (!c) return;
    if (c.tipo === 'EMPLEADOR') {
      this.router.navigate(['/empleador/perfil-publico', c.id]);
    } else {
      this.router.navigate(['/empleado/perfil-publico', c.id]);
    }
  }

  imprimirComprobante(): void {
    window.print();
  }

  versionDe(entrega: Entrega): number {
    const lista = this.detalle?.entregas || [];
    return lista.length - lista.indexOf(entrega);
  }

  textoEstadoEntrega(e: Entrega): { texto: string; clase: string } {
    if (e.estado === 'APROBADA') return { texto: 'Aprobada', clase: 'ok' };
    if (e.estado === 'CAMBIOS_SOLICITADOS') return { texto: 'Cambios pedidos', clase: 'no' };
    return { texto: 'En revisión', clase: 'warn' };
  }
}
