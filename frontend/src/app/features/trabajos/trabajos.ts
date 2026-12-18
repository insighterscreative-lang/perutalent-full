import { ChatEnVivoService } from 'src/app/core/services/chat-en-vivo.service';
import { OCULTO, analizarMensaje } from 'src/app/core/utils/filtro-contacto';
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
  ESTADOS_PAGO,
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
import { ContratoDocumentoComponent, ESTADOS_CONTRATO } from 'src/app/shared/components/contrato-documento/contrato-documento';
import { Contrato, ContratoService, MODALIDADES_CONTRATO, PropuestaContrato, calcularComision } from 'src/app/core/services/contrato.service';
import { PagoContratoService } from 'src/app/core/services/pago-contrato.service';

type Pestana = 'resumen' | 'chat' | 'entregas' | 'archivos' | 'pagos' | 'actividad';
type Modal = '' | 'entregar' | 'cambios' | 'calificar' | 'comprobante' | 'contratar' | 'contrato' | 'rechazar';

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
  imports: [CommonModule, FormsModule, RouterLink, TopbarComponent, AvatarComponent, ContratoDocumentoComponent],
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
  readonly estadosPago = ESTADOS_PAGO;
  readonly estadosContrato = ESTADOS_CONTRATO;
  readonly modalidades = MODALIDADES_CONTRATO;

  contrato: Contrato | null = null;
  propuesta: PropuestaContrato = this.propuestaVacia();
  aceptaContrato = false;
  motivoRechazo = '';
  readonly monto = formatoMonto;
  readonly fecha = formatoFecha;
  readonly hora = formatoHora;
  readonly tamano = formatoTamano;

  private subs = new Subscription();
  private sondeo?: Subscription;
  avisoContacto: string | null = null;
  /** Solo se ocultará un dato: se puede enviar igual. */
  avisoOculta = false;
  readonly OCULTO = OCULTO;
  otroEscribiendo = false;
  private timerEscribiendo: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private trabajos: TrabajoService,
    private calificaciones: CalificacionService,
    private perfilExtra: PerfilExtraService,
    private archivos: ArchivoService,
    private contratos: ContratoService,
    private pagoContrato: PagoContratoService,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private chatEnVivo: ChatEnVivoService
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
    this.chatEnVivo.iniciar();
    this.subs.add(this.chatEnVivo.eventos().subscribe(e => this.alEventoEnVivo(e.tipo, e.idPostulacion)));
  }

  private alEventoEnVivo(tipo: string, idPostulacion?: number): void {
    const abierto = !!idPostulacion && idPostulacion === this.idSeleccionado;
    if (tipo === 'mensaje') {
      if (abierto && this.pestana === 'chat') {
        this.ocultarEscribiendo();
        this.cargarMensajes(false);
      }
      this.refrescarBandeja();
    } else if (tipo === 'escribiendo' && abierto && this.pestana === 'chat') {
      this.otroEscribiendo = true;
      if (this.timerEscribiendo) clearTimeout(this.timerEscribiendo);
      this.timerEscribiendo = setTimeout(() => this.ocultarEscribiendo(), 4500);
      this.cdr.detectChanges();
      this.bajarChat();
    } else if (tipo === 'conectado') {
      if (this.pestana === 'chat') this.cargarMensajes(false);
      this.refrescarBandeja();
    }
  }

  private ocultarEscribiendo(): void {
    if (this.timerEscribiendo) clearTimeout(this.timerEscribiendo);
    this.timerEscribiendo = null;
    if (this.otroEscribiendo) {
      this.otroEscribiendo = false;
      this.cdr.detectChanges();
    }
  }

  /** Actualiza la lista de la izquierda sin cambiar el trabajo abierto. */
  private refrescarBandeja(): void {
    this.trabajos.bandeja().subscribe({
      next: lista => {
        this.bandeja = lista.map(i => i.idPostulacion === this.idSeleccionado && this.pestana === 'chat' ? { ...i, noLeidos: 0 } : i);
        this.cdr.detectChanges();
      }
    });
  }

  /** Mis mensajes de texto de la última hora en este chat (los últimos 15). */
  private misRecientes(): string[] {
    const desde = Date.now() - 60 * 60 * 1000;
    return this.mensajes
      .filter(m => m.mio && m.texto && new Date(m.fecha).getTime() >= desde)
      .map(m => m.texto as string)
      .slice(-15);
  }

  /** Todos mis mensajes de esta conversación, para la memoria larga del filtro. */
  private miHistorial(): string[] {
    return this.mensajes.filter(m => m.mio && m.texto).map(m => m.texto as string);
  }

  /** Parte el texto para resaltar lo que Pacta ocultó. */
  partesTexto(t: string): { oculto: boolean; t: string }[] {
    const out: { oculto: boolean; t: string }[] = [];
    t.split(OCULTO).forEach((p, i) => {
      if (i > 0) out.push({ oculto: true, t: OCULTO });
      if (p) out.push({ oculto: false, t: p });
    });
    return out;
  }

  alEscribir(texto: string): void {
    const a = texto.trim() ? analizarMensaje(texto, true, this.misRecientes(), this.miHistorial()) : null;
    this.avisoOculta = a?.accion === 'ocultar';
    this.avisoContacto = a && a.accion !== 'enviar' ? a.motivo : null;
    if (this.idSeleccionado && texto.trim()) this.chatEnVivo.escribiendo(this.idSeleccionado);
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.sondeo?.unsubscribe();
    if (this.timerEscribiendo) clearTimeout(this.timerEscribiendo);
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
    let indice = e === 'PRESELECCIONADO' || e === 'PENDIENTE_PAGO' ? -1 : e === 'CAMBIOS_SOLICITADOS' ? 0 : orden.indexOf(e);
    const nombres = ['Pago', 'En progreso', 'Entregado', 'Completado'];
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
    return !!this.detalle?.idTrabajo && this.detalle.estado !== 'FINALIZADO' && this.detalle.estado !== 'PENDIENTE_PAGO';
  }

  get modalidadTexto(): string {
    if (this.contrato?.estado === 'ACEPTADO') {
      return this.modalidades.find(m => m.id === this.contrato?.modalidad)?.nombre || this.contrato.modalidad;
    }
    return this.detalle?.oferta.modalidad || '';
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
      this.otroEscribiendo = false;
      this.avisoContacto = null;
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
        this.cargarContrato();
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
      // Respaldo por si la conexión en vivo está caída.
      this.sondeo = interval(15000).subscribe(() => {
        if (!this.chatEnVivo.conectado) this.cargarMensajes(false);
      });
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
    if (this.avisoContacto && !this.avisoOculta) return;
    this.enviando = true;
    this.trabajos.enviarMensaje(this.idSeleccionado, texto, this.archivoMensaje).subscribe({
      next: m => {
        this.mensajes = [...this.mensajes, m];
        this.textoMensaje = '';
        this.avisoContacto = null;
        this.avisoOculta = false;
        this.archivoMensaje = null;
        this.enviando = false;
        if (m.texto?.includes(OCULTO)) {
          this.errorDetalle = 'Se ocultó un dato de contacto. Si vuelve a pasar, tu cuenta pasará a revisión del equipo de Pacta.';
        }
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
    this.ejecutar(this.trabajos.aprobar(entrega.id), 'Entrega aprobada. Pacta transferirá el pago al freelancer.', 'resumen');
  }

  // ---------------- Contrato ----------------

  private propuestaVacia(): PropuestaContrato {
    return { monto: null, fechaInicio: '', fechaFin: '', entregables: '', modalidad: 'REMOTO', direccion: '', referencia: '', aceptaTerminos: false };
  }

  private hoy(sumarDias = 0): string {
    const d = new Date();
    d.setDate(d.getDate() + sumarDias);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  cargarContrato(): void {
    if (!this.detalle) return;
    const id = this.detalle.idPostulacion;
    this.contratos.actual(id).subscribe({
      next: c => {
        if (this.detalle?.idPostulacion !== id) return;
        this.contrato = c;
        this.cdr.detectChanges();
      },
      error: () => { this.contrato = null; this.cdr.detectChanges(); }
    });
  }

  get puedeProponer(): boolean {
    return !!this.detalle && !this.esEmpleado && !this.detalle.idTrabajo
      && (!this.contrato || this.contrato.estado === 'RECHAZADO' || this.contrato.estado === 'CANCELADO');
  }

  get comisionPropuesta() {
    return calcularComision(Number(this.propuesta.monto) || 0);
  }

  get hoyMinimo(): string {
    return this.hoy();
  }

  get esperandoPago(): boolean {
    return this.contrato?.estado === 'ACEPTADO' && this.contrato.estadoPago === 'PENDIENTE_PAGO';
  }

  abrirPropuesta(): void {
    if (!this.detalle) return;
    const o = this.detalle.oferta;
    this.propuesta = {
      monto: o.monto || null,
      fechaInicio: this.hoy(),
      fechaFin: this.hoy(14),
      entregables: (o.tareasEspecificas || '').trim(),
      modalidad: (o.modalidad || '').toLowerCase().includes('presencial') ? 'PRESENCIAL' : (o.modalidad || '').toLowerCase().includes('h') ? 'HIBRIDO' : 'REMOTO',
      direccion: '',
      referencia: '',
      aceptaTerminos: false
    };
    this.abrirModal('contratar');
  }

  enviarPropuesta(): void {
    if (!this.detalle) return;
    const p = this.propuesta;
    if (!p.monto || p.monto < 20) { this.errorModal = 'El monto mínimo es S/ 20.'; return; }
    if (!p.fechaInicio || !p.fechaFin) { this.errorModal = 'Indica las fechas.'; return; }
    if (p.fechaFin < p.fechaInicio) { this.errorModal = 'La entrega debe ser después del inicio.'; return; }
    if (p.entregables.trim().length < 10) { this.errorModal = 'Describe los entregables.'; return; }
    if (p.modalidad !== 'REMOTO' && p.direccion.trim().length < 5) { this.errorModal = 'Escribe la dirección del lugar de trabajo.'; return; }
    if (!p.aceptaTerminos) { this.errorModal = 'Acepta los términos para enviar el contrato.'; return; }
    this.procesando = true;
    this.errorModal = '';
    this.contratos.proponer(this.detalle.idPostulacion, p).subscribe({
      next: c => this.alCambiarContrato(c, 'Contrato enviado. Te avisaremos cuando lo firme.'),
      error: err => this.errorContrato(err)
    });
  }

  verContrato(): void {
    this.aceptaContrato = false;
    this.abrirModal('contrato');
  }

  firmarContrato(): void {
    if (!this.contrato) return;
    if (!this.aceptaContrato) { this.errorModal = 'Marca la casilla para aceptar el contrato.'; return; }
    this.procesando = true;
    this.contratos.aceptar(this.contrato.id).subscribe({
      next: c => this.alCambiarContrato(c, 'Firmaste el contrato. El trabajo empieza cuando el negocio pague.', true),
      error: err => this.errorContrato(err)
    });
  }

  abrirRechazo(): void {
    this.motivoRechazo = '';
    this.abrirModal('rechazar');
  }

  rechazarContrato(): void {
    if (!this.contrato) return;
    this.procesando = true;
    this.contratos.rechazar(this.contrato.id, this.motivoRechazo.trim()).subscribe({
      next: c => this.alCambiarContrato(c, 'Rechazaste el contrato. El negocio puede enviarte otro.'),
      error: err => this.errorContrato(err)
    });
  }

  cancelarPropuesta(): void {
    if (!this.contrato) return;
    this.procesando = true;
    this.contratos.cancelar(this.contrato.id).subscribe({
      next: c => this.alCambiarContrato(c, 'Cancelaste la propuesta.'),
      error: err => this.errorContrato(err)
    });
  }

  async pagarContrato(): Promise<void> {
    if (!this.contrato) return;
    const c = this.contrato;
    this.errorDetalle = '';
    this.procesando = true;
    this.cdr.detectChanges();
    try {
      const tokenId = await this.pagoContrato.obtenerToken(c);
      this.contratos.pagar(c.id, tokenId).subscribe({
        next: nuevo => this.alCambiarContrato(nuevo, 'Pago recibido. Pacta lo guarda hasta que apruebes la entrega.', true),
        error: err => this.errorContrato(err)
      });
    } catch (e: any) {
      this.procesando = false;
      if (e?.message && e.message !== 'cancelado') this.errorDetalle = e.message;
      this.cdr.detectChanges();
    }
  }

  imprimirContrato(): void {
    if (this.contrato) window.open('/contratos/' + this.contrato.id + '?imprimir=1', '_blank');
  }

  private alCambiarContrato(c: Contrato, aviso: string, recargar = false): void {
    this.contrato = c;
    this.procesando = false;
    this.cerrarModal();
    this.aviso = aviso;
    if (recargar && this.detalle) {
      this.cargarBandeja(this.detalle.idPostulacion);
    } else if (this.detalle) {
      this.detalle = { ...this.detalle, estadoContrato: c.estado };
    }
    this.cdr.detectChanges();
    setTimeout(() => { this.aviso = ''; this.cdr.detectChanges(); }, 5000);
  }

  private errorContrato(err: any): void {
    this.procesando = false;
    const mensaje = err?.error?.message || 'No se pudo completar la acción.';
    if (this.modal) this.errorModal = mensaje; else this.errorDetalle = mensaje;
    this.cdr.detectChanges();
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
