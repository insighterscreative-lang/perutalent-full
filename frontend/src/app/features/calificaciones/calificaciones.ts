import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, Subscription, debounceTime } from 'rxjs';

import { AuthService } from 'src/app/core/services/auth';
import { CalificacionService, ItemRanking, MisCalificaciones, PorCalificar, ResumenCalificaciones } from 'src/app/core/services/calificacion.service';
import { CatalogoService } from 'src/app/core/services/catalogo';
import { CatalogoItem } from 'src/app/core/models/catalogo';
import { AvatarComponent, EstrellasComponent, bloquearScroll } from 'src/app/shared/components/comunes/comunes';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

@Component({
  selector: 'app-calificaciones',
  standalone: true,
  imports: [CommonModule, FormsModule, TopbarComponent, AvatarComponent, EstrellasComponent],
  templateUrl: './calificaciones.html',
  styleUrl: './calificaciones.scss'
})
export class CalificacionesComponent implements OnInit, OnDestroy {

  tipo: 'EMPLEADOS' | 'EMPLEADORES' = 'EMPLEADORES';
  busqueda = '';
  rubro = '';
  orden = 'MEJOR';
  rubros: CatalogoItem[] = [];

  ranking: ItemRanking[] = [];
  cargando = true;
  error = '';

  mias?: MisCalificaciones;

  seleccionado: ItemRanking | null = null;
  resumen: ResumenCalificaciones | null = null;
  cargandoResumen = false;

  porCalificar: PorCalificar | null = null;
  puntuacion = 0;
  comentario = '';
  errorModal = '';
  enviando = false;

  private busqueda$ = new Subject<void>();
  private sub?: Subscription;

  constructor(
    private calificaciones: CalificacionService,
    private catalogo: CatalogoService,
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.tipo = this.auth.tieneRol('ROLE_EMPLEADO') ? 'EMPLEADORES' : 'EMPLEADOS';
    this.sub = this.busqueda$.pipe(debounceTime(300)).subscribe(() => this.cargarRanking());
    this.catalogo.listarCategorias().subscribe({ next: r => { this.rubros = r.data || []; this.cdr.detectChanges(); } });
    this.cargarRanking();
    this.cargarMias();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    bloquearScroll(false);
  }

  cambiarTipo(tipo: 'EMPLEADOS' | 'EMPLEADORES'): void {
    this.tipo = tipo;
    this.cargarRanking();
  }

  buscar(): void {
    this.busqueda$.next();
  }

  cargarRanking(): void {
    this.cargando = true;
    this.calificaciones.ranking(this.tipo, this.busqueda.trim(), this.rubro, this.orden).subscribe({
      next: lista => {
        this.ranking = lista;
        this.cargando = false;
        this.error = '';
        this.cdr.detectChanges();
      },
      error: err => {
        this.cargando = false;
        this.error = err?.error?.message || 'No se pudo cargar el ranking.';
        this.cdr.detectChanges();
      }
    });
  }

  cargarMias(): void {
    this.calificaciones.mias().subscribe({ next: m => { this.mias = m; this.cdr.detectChanges(); } });
  }

  abrirResenas(item: ItemRanking): void {
    this.seleccionado = item;
    this.resumen = null;
    this.cargandoResumen = true;
    bloquearScroll(true);
    const obs = item.tipo === 'EMPLEADOR' ? this.calificaciones.deEmpleador(item.id) : this.calificaciones.deEmpleado(item.id);
    obs.subscribe({
      next: r => { this.resumen = r; this.cargandoResumen = false; this.cdr.detectChanges(); },
      error: () => { this.cargandoResumen = false; this.cdr.detectChanges(); }
    });
  }

  cerrarResenas(): void {
    this.seleccionado = null;
    bloquearScroll(false);
  }

  verPerfil(item: ItemRanking): void {
    bloquearScroll(false);
    this.router.navigate([item.tipo === 'EMPLEADOR' ? '/empleador/perfil-publico' : '/empleado/perfil-publico', item.id]);
  }

  porcentaje(n: number): number {
    const total = this.resumen?.total || 0;
    return total ? (n * 100) / total : 0;
  }

  abrirCalificar(p: PorCalificar): void {
    this.porCalificar = p;
    this.puntuacion = 0;
    this.comentario = '';
    this.errorModal = '';
    bloquearScroll(true);
  }

  cerrarCalificar(): void {
    this.porCalificar = null;
    bloquearScroll(false);
  }

  enviarCalificacion(): void {
    if (!this.porCalificar) return;
    if (!this.puntuacion) { this.errorModal = 'Elige de 1 a 5 estrellas.'; return; }
    if (this.comentario.trim().length < 5) { this.errorModal = 'Escribe un comentario de al menos 5 caracteres.'; return; }
    this.enviando = true;
    this.calificaciones.calificar(this.porCalificar.idTrabajo, this.puntuacion, this.comentario.trim()).subscribe({
      next: () => {
        this.enviando = false;
        this.cerrarCalificar();
        this.cargarMias();
        this.cargarRanking();
      },
      error: err => {
        this.enviando = false;
        this.errorModal = err?.error?.message || 'No se pudo enviar la calificación.';
        this.cdr.detectChanges();
      }
    });
  }
}
