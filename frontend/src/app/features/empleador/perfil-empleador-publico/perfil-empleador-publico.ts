import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { EmpleadorPublicoResponse, TrabajoPerfil } from 'src/app/core/models/empleador';
import { EmpleadorService } from 'src/app/core/services/empleador';
import { AuthService } from 'src/app/core/services/auth';
import { CalificacionService, ResumenCalificaciones } from 'src/app/core/services/calificacion.service';
import { EstrellasComponent, bloquearScroll, formatoFecha, formatoMonto } from 'src/app/shared/components/comunes/comunes';
import { PortafolioComponent } from 'src/app/shared/components/perfil/portafolio';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

@Component({
  selector: 'app-perfil-empleador-publico',
  standalone: true,
  imports: [CommonModule, TopbarComponent, EstrellasComponent, PortafolioComponent],
  templateUrl: './perfil-empleador-publico.html',
  styleUrls: ['../../empleado/perfil-empleado/perfil-empleado.scss', '../../empleado/perfil-empleado-publico/perfil-empleado-publico.scss', './perfil-empleador-publico.scss']
})
export class PerfilEmpleadorPublicoComponent implements OnInit {

  idEmpleador!: number;
  perfil?: EmpleadorPublicoResponse;

  cargando = true;
  mensajeError = '';

  tabActiva: 'finalizados' | 'activos' = 'activos';
  seccion: 'sobre' | 'galeria' = 'sobre';
  calificaciones?: ResumenCalificaciones;
  ofertaAbierta: TrabajoPerfil | null = null;
  verResenas = false;

  readonly monto = formatoMonto;
  readonly fecha = formatoFecha;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService,
    private calificacionService: CalificacionService,
    private empleadorService: EmpleadorService,
    private cdr: ChangeDetectorRef
  ) {}

  get esEmpleado(): boolean {
    return this.auth.tieneRol('ROLE_EMPLEADO');
  }

  abrirOferta(t: TrabajoPerfil): void {
    this.ofertaAbierta = t;
    bloquearScroll(true);
  }

  cerrarOferta(): void {
    this.ofertaAbierta = null;
    bloquearScroll(false);
  }

  postular(t: TrabajoPerfil): void {
    bloquearScroll(false);
    this.router.navigate(['/postulaciones/ofertas', t.idOferta, 'postular']);
  }

  abrirResenas(): void {
    this.verResenas = true;
    bloquearScroll(true);
  }

  cerrarResenas(): void {
    this.verResenas = false;
    bloquearScroll(false);
  }

  obtenerSubtitulo(): string {
    const partes = [this.perfil?.tipoEmpleador, ...(this.perfil?.categorias ?? [])].filter(Boolean);
    return partes.join(' · ');
  }

  obtenerDetalleTrabajo(trabajo: TrabajoPerfil): string {
    return [trabajo.categoria, trabajo.modalidad].filter(Boolean).join(' · ');
  }

  ngOnInit(): void {
    this.idEmpleador = Number(this.route.snapshot.paramMap.get('idEmpleador'));

    if (!this.idEmpleador) {
      this.cargando = false;
      this.mensajeError = 'No se encontró la empresa seleccionada.';
      this.cdr.detectChanges();
      return;
    }

    this.obtenerPerfilPublico();
    this.calificacionService.deEmpleador(this.idEmpleador).subscribe({
      next: c => { this.calificaciones = c; this.cdr.detectChanges(); }
    });
  }

  obtenerPerfilPublico(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.empleadorService.obtenerPerfilPublico(this.idEmpleador).subscribe({
      next: (response) => {
        this.perfil = response.data;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al obtener perfil público de empleador:', error);

        this.cargando = false;

        if (error.status === 404) {
          this.mensajeError = 'No se encontró el perfil de la empresa.';
          this.cdr.detectChanges();
          return;
        }

        if (error.status === 401 || error.status === 403) {
          this.mensajeError = 'No estás autorizado para ver este perfil.';
          this.cdr.detectChanges();
          return;
        }

        this.mensajeError =
          error?.error?.message ||
          error?.error?.mensaje ||
          'No se pudo cargar el perfil de la empresa.';

        this.cdr.detectChanges();
      }
    });
  }

  cambiarTab(tab: 'finalizados' | 'activos'): void {
    this.tabActiva = tab;
  }

  volver(): void {
    window.history.back();
  }

  obtenerUrlLogo(): string {
    if (!this.perfil?.logoEmpleador || !this.idEmpleador) {
      return '';
    }

    return this.empleadorService.obtenerUrlLogoPublico(
      this.idEmpleador,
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

  visitarSitioWeb(): void {
    if (!this.perfil?.sitioWeb) {
      return;
    }

    let url = this.perfil.sitioWeb.trim();

    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = `https://${url}`;
    }

    window.open(url, '_blank');
  }

}
