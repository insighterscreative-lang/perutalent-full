import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, map, of, switchMap } from 'rxjs';

import {
  MiPostulacionResponseDTO,
  PostulacionService
} from '../../../core/services/postulacion';
import { TopbarComponent } from '../../../shared/components/topbar/topbar';

interface PasoSeguimiento {
  nombre: string;
  detalle: string;
  tipo: 'hecho' | 'actual' | 'futuro' | 'rechazo';
  icono: string;
}

interface PestanaEstado {
  id: string;
  nombre: string;
  cantidad: number;
}

@Component({
  selector: 'app-mis-postulaciones',
  standalone: true,
  imports: [CommonModule, TopbarComponent],
  templateUrl: './mis-postulaciones.html',
  styleUrl: './mis-postulaciones.scss'
})
export class MisPostulacionesComponent implements OnInit {

  // Se cargan todas las postulaciones (de 20 en 20, el máximo del servidor)
  // para poder contar y filtrar por estado sin cambiar el backend.
  todas: MiPostulacionResponseDTO[] = [];
  filtradas: MiPostulacionResponseDTO[] = [];
  postulaciones: MiPostulacionResponseDTO[] = [];
  postulacionSeleccionada: MiPostulacionResponseDTO | null = null;
  detalleAbierto = false;
  pasos: PasoSeguimiento[] = [];

  filtroEstado = 'todas';
  pestanas: PestanaEstado[] = [];

  paginaActual = 0;
  tamanioPagina = 9;
  totalPaginas = 0;

  cargando = true;
  mensajeError = '';
  abriendoCvId: number | null = null;

  private readonly tamanioLote = 20;

  constructor(
    private postulacionService: PostulacionService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarPostulaciones();
  }

  cargarPostulaciones(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.postulacionService
      .listarMisPostulaciones(0, this.tamanioLote)
      .pipe(
        switchMap((response) => {
          const primera = response.data?.content ?? [];
          const totalPaginas = response.data?.totalPages ?? 1;

          if (totalPaginas <= 1) {
            return of(primera);
          }

          const resto = Array.from({ length: totalPaginas - 1 }, (_, i) =>
            this.postulacionService.listarMisPostulaciones(i + 1, this.tamanioLote)
          );

          return forkJoin(resto).pipe(
            map((respuestas) => [
              ...primera,
              ...respuestas.flatMap((r) => r.data?.content ?? [])
            ])
          );
        })
      )
      .subscribe({
        next: (lista) => {
          this.todas = lista;
          this.cargando = false;
          this.actualizarPestanas();
          this.aplicarFiltro(this.filtroEstado, this.paginaActual);
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error cargando mis postulaciones:', error);

          this.cargando = false;
          this.mensajeError =
            error.error?.message ||
            error.error?.mensaje ||
            error.error?.error ||
            'No se pudieron cargar tus postulaciones.';

          this.cdr.detectChanges();
        }
      });
  }

  private actualizarPestanas(): void {
    const contar = (estado: string) => this.todas.filter((p) => p.estadoPostulacion === estado).length;

    this.pestanas = [
      { id: 'todas', nombre: 'Todas', cantidad: this.todas.length },
      { id: 'PENDIENTE', nombre: 'En revisión', cantidad: contar('PENDIENTE') },
      { id: 'ACEPTADA', nombre: 'Preseleccionado', cantidad: contar('ACEPTADA') },
      { id: 'CONTRATADA', nombre: 'Contratado', cantidad: contar('CONTRATADA') },
      { id: 'RECHAZADA', nombre: 'No seleccionado', cantidad: contar('RECHAZADA') }
    ];
  }

  aplicarFiltro(estado: string, pagina = 0): void {
    this.filtroEstado = estado;
    this.filtradas = estado === 'todas'
      ? this.todas
      : this.todas.filter((p) => p.estadoPostulacion === estado);
    this.totalPaginas = Math.ceil(this.filtradas.length / this.tamanioPagina);
    this.irAPagina(Math.min(pagina, Math.max(this.totalPaginas - 1, 0)));
  }

  irAPagina(pagina: number): void {
    if (pagina < 0 || (this.totalPaginas > 0 && pagina >= this.totalPaginas)) {
      return;
    }

    this.paginaActual = pagina;
    const inicio = pagina * this.tamanioPagina;
    this.postulaciones = this.filtradas.slice(inicio, inicio + this.tamanioPagina);
  }

  get primeraPagina(): boolean {
    return this.paginaActual === 0;
  }

  get ultimaPagina(): boolean {
    return this.paginaActual >= this.totalPaginas - 1;
  }

  abrirDetalle(postulacion: MiPostulacionResponseDTO): void {
    this.postulacionSeleccionada = postulacion;
    this.pasos = this.construirPasos(postulacion);
    this.detalleAbierto = false;
    document.body.style.overflow = 'hidden';
    this.cdr.detectChanges();

    setTimeout(() => {
      this.detalleAbierto = true;
      this.cdr.detectChanges();
    }, 20);
  }

  cerrarDetalle(): void {
    this.detalleAbierto = false;
    document.body.style.overflow = '';
    this.cdr.detectChanges();

    setTimeout(() => {
      if (!this.detalleAbierto) {
        this.postulacionSeleccionada = null;
        this.cdr.detectChanges();
      }
    }, 220);
  }

  private construirPasos(postulacion: MiPostulacionResponseDTO): PasoSeguimiento[] {
    const estado = postulacion.estadoPostulacion;
    const pendiente = estado !== 'ACEPTADA' && estado !== 'RECHAZADA' && estado !== 'CONTRATADA';

    const final: PasoSeguimiento = estado === 'RECHAZADA'
      ? { nombre: 'No seleccionado', detalle: 'No continuarás en este proceso', tipo: 'rechazo', icono: '×' }
      : estado === 'CONTRATADA'
        ? { nombre: 'Contratado', detalle: 'Sigue el trabajo desde Trabajos', tipo: 'hecho', icono: '✓' }
      : estado === 'ACEPTADA'
        ? { nombre: 'Preseleccionado', detalle: 'Ya puedes conversar con la empresa', tipo: 'hecho', icono: '✓' }
        : { nombre: 'Decisión del empleador', detalle: 'Pendiente', tipo: 'futuro', icono: '' };

    return [
      { nombre: 'Postulación enviada', detalle: this.formatearFecha(postulacion.fechaPostulacion), tipo: 'hecho', icono: '✓' },
      pendiente
        ? { nombre: 'En revisión', detalle: 'El empleador aún no responde', tipo: 'actual', icono: '•' }
        : { nombre: 'En revisión', detalle: 'Revisada', tipo: 'hecho', icono: '✓' },
      final
    ];
  }

  abrirCv(postulacion: MiPostulacionResponseDTO): void {
    if (!postulacion.cvDisponible || this.abriendoCvId !== null) {
      return;
    }

    this.mensajeError = '';
    this.abriendoCvId = postulacion.idPostulacion;
    this.cdr.detectChanges();

    this.postulacionService.descargarCv(postulacion.idPostulacion).subscribe({
      next: (blob) => {
        const archivo = new Blob([blob], { type: 'application/pdf' });
        const url = URL.createObjectURL(archivo);

        window.open(url, '_blank', 'noopener,noreferrer');

        setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 60000);

        this.abriendoCvId = null;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error abriendo el CV utilizado:', error);

        this.abriendoCvId = null;
        this.mensajeError =
          error.error?.message ||
          error.error?.mensaje ||
          'No se pudo abrir el CV utilizado en esta postulación.';

        this.cdr.detectChanges();
      }
    });
  }

  verPerfilEmpleador(postulacion: MiPostulacionResponseDTO): void {
    if (!postulacion.idEmpleador) {
      return;
    }

    this.cerrarDetalle();
    this.router.navigate([
      '/empleador/perfil-publico',
      postulacion.idEmpleador
    ]);
  }

  explorarOfertas(): void {
    this.cerrarDetalle();
    this.router.navigate(['/ofertas']);
  }

  volverPerfil(): void {
    this.cerrarDetalle();
    this.router.navigate(['/empleado/perfil']);
  }

  obtenerTextoEstado(estado: string): string {
    switch (estado) {
      case 'PENDIENTE':
        return 'Pendiente de revisión';
      case 'ACEPTADA':
        return 'Preseleccionado';
      case 'CONTRATADA':
        return 'Contratado';
      case 'RECHAZADA':
        return 'No seleccionado';
      default:
        return estado || 'Sin estado';
    }
  }

  tieneChat(postulacion: MiPostulacionResponseDTO): boolean {
    return postulacion.estadoPostulacion === 'ACEPTADA' || postulacion.estadoPostulacion === 'CONTRATADA';
  }

  abrirChat(postulacion: MiPostulacionResponseDTO): void {
    document.documentElement.style.overflow = '';
    this.router.navigate(['/trabajos', postulacion.idPostulacion], { queryParams: { tab: postulacion.estadoPostulacion === 'CONTRATADA' ? 'resumen' : 'chat' } });
  }

  obtenerClaseEstado(estado: string): string {
    switch (estado) {
      case 'CONTRATADA':
        return 'ok';
      case 'ACEPTADA':
        return 'ok';
      case 'RECHAZADA':
        return 'no';
      default:
        return 'espera';
    }
  }

  obtenerTextoDisponibilidadOferta(postulacion: MiPostulacionResponseDTO): string {
    return postulacion.ofertaFinalizada ? 'Oferta cerrada' : 'Oferta vigente';
  }

  textoMonto(monto: number | null | undefined): string {
    return monto !== null && monto !== undefined ? `S/\u00a0${monto}` : 'No indicado';
  }

  formatearFecha(fecha: string | null | undefined): string {
    if (!fecha) {
      return 'No registrada';
    }

    const partes = fecha.substring(0, 10).split('-');

    if (partes.length !== 3) {
      return fecha;
    }

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
}
