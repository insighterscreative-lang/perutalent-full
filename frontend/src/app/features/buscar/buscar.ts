import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';

import { AuthService } from 'src/app/core/services/auth';
import { BusquedaService, PerfilEncontrado } from 'src/app/core/services/busqueda.service';
import { OfertaService } from 'src/app/core/services/oferta.service';
import { Oferta } from 'src/app/core/models/oferta';
import { AvatarComponent, EstrellasComponent, formatoMonto } from 'src/app/shared/components/comunes/comunes';
import { TopbarComponent } from 'src/app/shared/components/topbar/topbar';

type Pestana = 'ofertas' | 'freelancers' | 'empresas';

@Component({
  selector: 'app-buscar',
  standalone: true,
  imports: [CommonModule, TopbarComponent, AvatarComponent, EstrellasComponent],
  templateUrl: './buscar.html',
  styleUrl: './buscar.scss'
})
export class BuscarComponent implements OnInit {

  q = signal('');
  cargando = signal(true);
  pestana = signal<Pestana>('freelancers');
  ofertas = signal<Oferta[]>([]);
  freelancers = signal<PerfilEncontrado[]>([]);
  empresas = signal<PerfilEncontrado[]>([]);

  readonly monto = formatoMonto;

  pestanas = computed(() => {
    const lista: { id: Pestana; nombre: string; n: number }[] = [];
    if (this.verOfertas) lista.push({ id: 'ofertas', nombre: 'Ofertas', n: this.ofertas().length });
    lista.push({ id: 'freelancers', nombre: 'Freelancers', n: this.freelancers().length });
    lista.push({ id: 'empresas', nombre: 'Empresas', n: this.empresas().length });
    return lista;
  });

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService,
    private busqueda: BusquedaService,
    private ofertaService: OfertaService
  ) {}

  get visitante(): boolean {
    return !this.auth.estaAutenticado();
  }

  get verOfertas(): boolean {
    return this.visitante || this.auth.tieneRol('ROLE_EMPLEADO');
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => this.buscar((params.get('q') || '').trim()));
  }

  private buscar(q: string): void {
    this.q.set(q);
    this.cargando.set(true);
    const ofertas$ = this.verOfertas
      ? this.ofertaService.filtrarOfertas({ palabraClave: q } as any, 0, 30).pipe(map(p => p.content || []), catchError(() => of([] as Oferta[])))
      : of([] as Oferta[]);
    forkJoin({
      ofertas: ofertas$,
      freelancers: this.busqueda.freelancers(q).pipe(catchError(() => of([] as PerfilEncontrado[]))),
      empresas: this.busqueda.empresas(q).pipe(catchError(() => of([] as PerfilEncontrado[])))
    }).subscribe(r => {
      this.ofertas.set(r.ofertas);
      this.freelancers.set(r.freelancers);
      this.empresas.set(r.empresas);
      const primera = this.pestanas().find(p => p.n > 0);
      this.pestana.set(primera ? primera.id : (this.verOfertas ? 'ofertas' : 'freelancers'));
      this.cargando.set(false);
    });
  }

  persona(p: PerfilEncontrado) {
    return { tipo: p.tipo, id: p.id, nombre: p.nombre, iniciales: p.iniciales, tieneImagen: p.tieneImagen };
  }

  abrirPerfil(p: PerfilEncontrado): void {
    if (p.tipo === 'EMPLEADO') {
      this.router.navigate(['/empleado/perfil-publico', p.id]);
    } else if (this.visitante) {
      this.router.navigate(['/register']);
    } else {
      this.router.navigate(['/empleador/perfil-publico', p.id]);
    }
  }

  abrirOferta(o: Oferta): void {
    this.router.navigate(['/ofertas'], { queryParams: { q: o.titulo } });
  }
}
