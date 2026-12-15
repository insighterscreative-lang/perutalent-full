import { CommonModule, DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

import { EmpleadoService } from 'src/app/core/services/empleado';
import { EmpleadoResponse, TrabajoPerfil } from 'src/app/core/models/empleado';
import { CalificacionService, ResumenCalificaciones } from 'src/app/core/services/calificacion.service';
import { SuscripcionService } from 'src/app/core/services/suscripcion';
import { ResumenPagos, TrabajoService } from 'src/app/core/services/trabajo.service';
import { EstrellasComponent, bloquearScroll, formatoMonto } from 'src/app/shared/components/comunes/comunes';
import { CertificadosComponent } from 'src/app/shared/components/perfil/certificados';
import { DetalleTrabajoComponent } from 'src/app/shared/components/perfil/detalle-trabajo';
import { ExperienciasComponent } from 'src/app/shared/components/perfil/experiencias';
import { PortafolioComponent } from 'src/app/shared/components/perfil/portafolio';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

export type SeccionPerfil = 'info' | 'descripcion' | 'experiencia' | 'certificados' | 'portafolio';

@Component({
  selector: 'app-perfil-empleado',
  standalone: true,
  imports: [CommonModule, DatePipe, TopbarComponent, EstrellasComponent, ExperienciasComponent, CertificadosComponent, PortafolioComponent, DetalleTrabajoComponent],
  templateUrl: './perfil-empleado.html',
  styleUrl: './perfil-empleado.scss'
})
export class PerfilEmpleadoComponent implements OnInit {

  perfil?: EmpleadoResponse;

  cargando = true;
  mensajeError = '';

  tabActiva: 'finalizados' | 'activos' = 'finalizados';
  seccion: SeccionPerfil = 'info';
  calificaciones?: ResumenCalificaciones;
  pagos?: ResumenPagos;
  plan = '';
  trabajoAbierto: TrabajoPerfil | null = null;

  readonly secciones: { id: SeccionPerfil; nombre: string }[] = [
    { id: 'info', nombre: 'Info. personal' },
    { id: 'descripcion', nombre: 'Descripción' },
    { id: 'experiencia', nombre: 'Experiencia' },
    { id: 'certificados', nombre: 'Certificados' },
    { id: 'portafolio', nombre: 'Portafolio' }
  ];

  readonly monto = formatoMonto;

  constructor(
    private empleadoService: EmpleadoService,
    private calificacionService: CalificacionService,
    private trabajoService: TrabajoService,
    private suscripcionService: SuscripcionService,
    public router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.obtenerPerfil();
    this.trabajoService.pagos().subscribe({ next: p => { this.pagos = p; this.cdr.detectChanges(); } });
    this.suscripcionService.obtenerMiSuscripcion().subscribe({ next: s => { this.plan = s?.nombrePlan || ''; this.cdr.detectChanges(); }, error: () => {} });
  }

  get puedeAgregar(): boolean {
    return this.seccion === 'experiencia' || this.seccion === 'certificados' || this.seccion === 'portafolio';
  }

  get categoriaPrincipal(): string {
    return this.perfil?.categorias?.[0] || '';
  }

  abrirTrabajo(t: TrabajoPerfil): void {
    this.trabajoAbierto = t;
    bloquearScroll(true);
  }

  cerrarTrabajo(): void {
    this.trabajoAbierto = null;
    bloquearScroll(false);
  }

  verPagos(): void {
    this.router.navigate(['/pagos']);
  }

  obtenerPerfil(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.empleadoService.obtenerPerfil().subscribe({
      next: (response) => {
        this.perfil = response.data;
        this.cargando = false;
        this.cdr.detectChanges();
        if (this.perfil?.idEmpleado) {
          this.calificacionService.deEmpleado(this.perfil.idEmpleado).subscribe({
            next: c => { this.calificaciones = c; this.cdr.detectChanges(); }
          });
        }
      },
      error: (error) => {
        console.error('Error al obtener perfil:', error);

        this.cargando = false;

        if (error.status === 404) {
          this.router.navigate(['/empleado/crear-perfil']);
          this.cdr.detectChanges();
          return;
        }

        if (error.status === 401 || error.status === 403) {
          this.mensajeError = 'No estás autorizado. Inicia sesión nuevamente.';
          this.cdr.detectChanges();
          return;
        }

        this.mensajeError = error?.error?.message || 'No se pudo cargar el perfil';
        this.cdr.detectChanges();
      }
    });
  }

  cambiarTab(tab: 'finalizados' | 'activos'): void {
    this.tabActiva = tab;
  }

  verComoEmpleador(): void {
    if (this.perfil?.idEmpleado) {
      this.router.navigate(['/empleado/perfil-publico', this.perfil.idEmpleado]);
    }
  }

  editarPerfil(): void {
    this.router.navigate(['/empleado/editar-perfil']);
  }

  verOfertas(): void {
    this.router.navigate(['/ofertas']);
  }

  verRecomendaciones(): void {
    this.router.navigate(['/ofertas/para-ti']);
  }

  verMisPostulaciones(): void {
    this.router.navigate(['/empleado/mis-postulaciones']);
  }

  descargarCV(): void {
    if (!this.perfil?.curriculum) {
      this.mensajeError = 'No tienes un CV cargado en tu perfil.';
      return;
    }

    if (this.esUrlPublica(this.perfil.curriculum)) {
      window.open(this.perfil.curriculum, '_blank');
      return;
    }

    this.empleadoService.descargarCvPerfil().subscribe({
      next: (archivo) => {
        const blob = new Blob([archivo], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);

        window.open(url, '_blank');

        setTimeout(() => {
          window.URL.revokeObjectURL(url);
        }, 60000);
      },
      error: (error) => {
        console.error('Error al descargar CV:', error);
        this.mensajeError = error?.error?.message || 'No se pudo descargar el CV';
        this.cdr.detectChanges();
      }
    });
  }

  private esUrlPublica(valor: string): boolean {
    return /^https?:\/\//i.test(valor.trim());
  }

  obtenerUrlFotoPerfil(): string {
    if (!this.perfil?.fotoPerfil || !this.perfil.idEmpleado) {
      return '';
    }

    return this.empleadoService.obtenerUrlFotoPerfilPublica(
      this.perfil.idEmpleado,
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

  obtenerDisponibilidadEquipo(): string[] {
    if (!this.perfil?.disponibilidadEquipo) {
      return [];
    }

    return this.perfil.disponibilidadEquipo
      .split(',')
      .map(item => item.trim())
      .filter(item => item.length > 0);
  }

  nombreArchivoCv(): string {
    const nombre = (this.perfil?.nombre || '').trim().split(' ')[0];
    return nombre ? `CV de ${nombre}` : 'Mi CV';
  }

  tipoArchivoCv(): string {
    const ruta = (this.perfil?.curriculum || '').split('?')[0].toLowerCase();
    const ext = ruta.includes('.') ? ruta.split('.').pop() || '' : '';
    return ext && ext.length <= 4 ? ext.toUpperCase() : 'PDF';
  }

  private gruposCache?: { perfil: EmpleadoResponse; grupos: { titulo: string; items: string[] }[] };

  gruposLaborales(): { titulo: string; items: string[] }[] {
    if (!this.perfil) {
      return [];
    }

    if (this.gruposCache?.perfil === this.perfil) {
      return this.gruposCache.grupos;
    }

    const grupos = [
      { titulo: 'Habilidades', items: this.perfil.habilidades || [] },
      { titulo: 'Categorías', items: this.perfil.categorias || [] },
      { titulo: 'Herramientas', items: this.perfil.herramientas || [] },
      { titulo: 'Modalidades', items: this.perfil.modalidades || [] },
      { titulo: 'Disponibilidad de equipo', items: this.obtenerDisponibilidadEquipo() }
    ].filter(grupo => grupo.items.length > 0);

    this.gruposCache = { perfil: this.perfil, grupos };
    return grupos;
  }
}