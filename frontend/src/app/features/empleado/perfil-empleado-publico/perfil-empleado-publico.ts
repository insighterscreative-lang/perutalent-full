import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { EmpleadoService } from 'src/app/core/services/empleado';
import { EmpleadoPublicoResponse, TrabajoPerfil } from 'src/app/core/models/empleado';
import { CalificacionService, ResumenCalificaciones } from 'src/app/core/services/calificacion.service';
import { AuthService } from 'src/app/core/services/auth';
import { EstrellasComponent, bloquearScroll } from 'src/app/shared/components/comunes/comunes';
import { CertificadosComponent } from 'src/app/shared/components/perfil/certificados';
import { DetalleTrabajoComponent } from 'src/app/shared/components/perfil/detalle-trabajo';
import { ExperienciasComponent } from 'src/app/shared/components/perfil/experiencias';
import { PortafolioComponent } from 'src/app/shared/components/perfil/portafolio';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

@Component({
  selector: 'app-perfil-empleado-publico',
  standalone: true,
  imports: [CommonModule, TopbarComponent, EstrellasComponent, ExperienciasComponent, CertificadosComponent, PortafolioComponent, DetalleTrabajoComponent],
  templateUrl: './perfil-empleado-publico.html',
  styleUrls: ['../perfil-empleado/perfil-empleado.scss', './perfil-empleado-publico.scss']
})
export class PerfilEmpleadoPublicoComponent implements OnInit {

  idEmpleado!: number;

  perfil?: EmpleadoPublicoResponse;

  cargando = true;
  mensajeError = '';

  tabActiva: 'finalizados' | 'activos' = 'finalizados';
  seccion: 'descripcion' | 'experiencia' | 'certificados' | 'portafolio' = 'descripcion';
  calificaciones?: ResumenCalificaciones;
  categoria = '';
  trabajoAbierto: TrabajoPerfil | null = null;
  verResenas = false;

  readonly secciones = [
    { id: 'descripcion' as const, nombre: 'Descripción profesional' },
    { id: 'experiencia' as const, nombre: 'Experiencia' },
    { id: 'certificados' as const, nombre: 'Certificados' },
    { id: 'portafolio' as const, nombre: 'Portafolio' }
  ];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private empleadoService: EmpleadoService,
    private calificacionService: CalificacionService,
    private auth: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  get visitante(): boolean {
    return !this.auth.estaAutenticado();
  }

  irARegistro(): void {
    this.router.navigate(['/register']);
  }

  get esPropio(): boolean {
    return this.auth.tieneRol('ROLE_EMPLEADO');
  }

  abrirTrabajo(t: TrabajoPerfil): void {
    this.trabajoAbierto = t;
    bloquearScroll(true);
  }

  cerrarTrabajo(): void {
    this.trabajoAbierto = null;
    bloquearScroll(false);
  }

  abrirResenas(): void {
    this.verResenas = true;
    bloquearScroll(true);
  }

  cerrarResenas(): void {
    this.verResenas = false;
    bloquearScroll(false);
  }

  ngOnInit(): void {
    this.idEmpleado = Number(this.route.snapshot.paramMap.get('idEmpleado'));

    if (!this.idEmpleado) {
      this.cargando = false;
      this.mensajeError = 'No se encontró el empleado seleccionado.';
      this.cdr.detectChanges();
      return;
    }

    this.categoria = this.route.snapshot.queryParamMap.get('categoria') || '';
    if (this.categoria) this.seccion = 'portafolio';
    this.obtenerPerfilPublico();
    this.calificacionService.deEmpleado(this.idEmpleado).subscribe({
      next: c => { this.calificaciones = c; this.cdr.detectChanges(); }
    });
  }

  obtenerPerfilPublico(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.empleadoService.obtenerPerfilPublico(this.idEmpleado).subscribe({
      next: (response) => {
        this.perfil = response.data;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error al obtener perfil público:', error);

        this.cargando = false;

        if (error.status === 404) {
          this.mensajeError = 'No se encontró el perfil del empleado.';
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
          'No se pudo cargar el perfil del empleado.';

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

  obtenerUrlFotoPerfil(): string {
    if (!this.perfil?.fotoPerfil || !this.idEmpleado) {
      return '';
    }

    return this.empleadoService.obtenerUrlFotoPerfilPublica(
      this.idEmpleado,
      this.perfil.fotoPerfil
    );
  }

  obtenerIniciales(): string {
    if (!this.perfil) {
      return 'UP';
    }

    const nombre = this.perfil.nombre?.charAt(0) || '';
    const apellido = this.perfil.apellido?.charAt(0) || '';

    return `${nombre}${apellido}`.toUpperCase();
  }

  obtenerSubtitulo(): string {
    const partes = [...(this.perfil?.categorias ?? [])];

    if (this.perfil?.distrito) {
      partes.push(this.perfil.distrito);
    }

    return partes.length ? partes.join(' · ') : 'Empleado independiente';
  }

  obtenerDetalleTrabajo(trabajo: TrabajoPerfil): string {
    return [trabajo.categoria, trabajo.modalidad].filter(Boolean).join(' · ');
  }

  obtenerDisponibilidadEquipo(): string[] {
    if (!this.perfil?.disponibilidadEquipo) {
      return [];
    }

    return this.perfil.disponibilidadEquipo
      .split(',')
      .map(item => item.trim())
      .filter(item => item.length > 0);
  }
}