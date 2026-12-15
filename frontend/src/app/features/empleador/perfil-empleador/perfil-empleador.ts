import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

import { EmpleadorService } from 'src/app/core/services/empleador';
import { SuscripcionService } from 'src/app/core/services/suscripcion';
import { UsoPlanUsuario } from 'src/app/core/models/suscripcion';
import { EmpleadorResponse, TrabajoPerfil } from 'src/app/core/models/empleador';
import { CalificacionService, ResumenCalificaciones } from 'src/app/core/services/calificacion.service';
import { ResumenPagos, TrabajoService } from 'src/app/core/services/trabajo.service';
import { EstrellasComponent, bloquearScroll, formatoMonto } from 'src/app/shared/components/comunes/comunes';
import { DetalleTrabajoComponent } from 'src/app/shared/components/perfil/detalle-trabajo';
import { PortafolioComponent } from 'src/app/shared/components/perfil/portafolio';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

@Component({
  selector: 'app-perfil-empleador',
  standalone: true,
  imports: [CommonModule, TopbarComponent, EstrellasComponent, PortafolioComponent, DetalleTrabajoComponent],
  templateUrl: './perfil-empleador.html',
  styleUrls: ['../../empleado/perfil-empleado/perfil-empleado.scss', './perfil-empleador.scss']
})
export class PerfilEmpleadorComponent implements OnInit {

  perfil?: EmpleadorResponse;

  cargando = true;
  mensajeError = '';
  cargandoUsoPlan = false;

  miUso?: UsoPlanUsuario;

  tabActiva: 'finalizados' | 'activos' = 'activos';
  seccion: 'datos' | 'sobre' | 'galeria' = 'datos';
  calificaciones?: ResumenCalificaciones;
  pagos?: ResumenPagos;
  trabajoAbierto: TrabajoPerfil | null = null;

  readonly secciones = [
    { id: 'datos' as const, nombre: 'Datos de la empresa' },
    { id: 'sobre' as const, nombre: 'Sobre la empresa' },
    { id: 'galeria' as const, nombre: 'Galería' }
  ];

  readonly monto = formatoMonto;

  constructor(
    private empleadorService: EmpleadorService,
    private suscripcionService: SuscripcionService,
    private calificacionService: CalificacionService,
    private trabajoService: TrabajoService,
    public router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  get trabajos(): TrabajoPerfil[] {
    if (!this.perfil) return [];
    return [...(this.perfil.trabajosActivosDetalle || []), ...(this.perfil.trabajosFinalizadosDetalle || [])]
      .filter(t => !!t.idTrabajo);
  }

  get trabajosActivos(): TrabajoPerfil[] {
    return this.trabajos.filter(t => t.estadoTrabajo !== 'FINALIZADO');
  }

  get trabajosFinalizados(): TrabajoPerfil[] {
    return this.trabajos.filter(t => t.estadoTrabajo === 'FINALIZADO');
  }

  abrirTrabajo(t: TrabajoPerfil): void {
    this.trabajoAbierto = t;
    bloquearScroll(true);
  }

  cerrarTrabajo(): void {
    this.trabajoAbierto = null;
    bloquearScroll(false);
  }

  obtenerSubtitulo(): string {
    const partes = [this.perfil?.tipoEmpleador, ...(this.perfil?.categorias ?? [])].filter(Boolean);
    return partes.join(' · ');
  }

  obtenerDetalleTrabajo(trabajo: TrabajoPerfil): string {
    return [trabajo.categoria, trabajo.modalidad].filter(Boolean).join(' · ');
  }

  verComoEmpleado(): void {
    if (this.perfil?.idEmpleador) {
      this.router.navigate(['/empleador/perfil-publico', this.perfil.idEmpleador]);
    }
  }

  ngOnInit(): void {
    this.obtenerPerfil();
    this.cargarMiUsoPlan();
    this.trabajoService.pagos().subscribe({ next: p => { this.pagos = p; this.cdr.detectChanges(); } });
  }

  obtenerPerfil(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.empleadorService.obtenerPerfil().subscribe({
      next: (response) => {
        this.perfil = response.data;
        if (this.perfil?.idEmpleador) {
          this.calificacionService.deEmpleador(this.perfil.idEmpleador).subscribe({
            next: c => { this.calificaciones = c; this.cdr.detectChanges(); }
          });
        }
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al obtener perfil empleador:', error);

        this.cargando = false;

        if (error.status === 404) {
          this.router.navigate(['/empleador/crear-perfil']);
          this.cdr.detectChanges();
          return;
        }

        if (error.status === 401 || error.status === 403) {
          this.mensajeError = 'No estás autorizado. Inicia sesión nuevamente.';
          this.cdr.detectChanges();
          return;
        }

        this.mensajeError = error?.error?.message || 'No se pudo cargar el perfil del empleador';
        this.cdr.detectChanges();
      }
    });
  }

  cambiarTab(tab: 'finalizados' | 'activos'): void {
    this.tabActiva = tab;
  }

  get limiteOfertasAlcanzado(): boolean {
    const restantes = this.miUso?.ofertasRestantes;

    return restantes !== null && restantes !== undefined && restantes <= 0;
  }

  get detalleUsoOfertas(): string {
    if (!this.miUso || this.miUso.maxOfertasActivas === null || this.miUso.maxOfertasActivas === undefined) {
      return 'Tu plan actual permite publicar ofertas activas sin límite.';
    }

    return `Tienes ${this.miUso.ofertasPublicadas} de ${this.miUso.maxOfertasActivas} ofertas activas permitidas.`;
  }

  cargarMiUsoPlan(): void {
    this.cargandoUsoPlan = true;

    this.suscripcionService.obtenerMiUso().subscribe({
      next: (uso) => {
        this.miUso = uso;
        this.cargandoUsoPlan = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error cargando uso del plan:', error);
        this.cargandoUsoPlan = false;
        this.cdr.detectChanges();
      }
    });
  }

  crearOferta(): void {
    if (this.limiteOfertasAlcanzado) {
      return;
    }

    this.router.navigate(['/empleador/ofertas/crear']);
  }

  irSuscripciones(): void {
    this.router.navigate(['/suscripciones']);
  }

  editarPerfil(): void {
    this.router.navigate(['/empleador/editar-perfil']);
  }

  verMisOfertas(): void {
    this.router.navigate(['/empleador/mis-ofertas']);
  }

  obtenerUrlLogo(): string {
    if (!this.perfil?.logoEmpleador || !this.perfil.idEmpleador) {
      return '';
    }

    return this.empleadorService.obtenerUrlLogoPublico(
      this.perfil.idEmpleador,
      this.perfil.logoEmpleador
    );
  }

  obtenerIniciales(): string {
    if (!this.perfil?.nombreComercial) {
      return 'EP';
    }

    return this.perfil.nombreComercial
      .split(' ')
      .slice(0, 2)
      .map(palabra => palabra.charAt(0))
      .join('')
      .toUpperCase();
  }

  tieneContactoOpcional(): boolean {
    return !!(
      this.perfil?.sitioWeb ||
      this.perfil?.correoContacto ||
      this.perfil?.telefonoContacto
    );
  }
}