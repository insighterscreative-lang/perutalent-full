import { ChatEnVivoService } from 'src/app/core/services/chat-en-vivo.service';
import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IsActiveMatchOptions, Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../../core/services/auth';
import { CLAVE_TEMA, TemaService } from '../../../core/services/tema.service';
import { TrabajoService } from '../../../core/services/trabajo.service';
import { EmpleadoService } from '../../../core/services/empleado';
import { EmpleadorService } from '../../../core/services/empleador';
import { CobroAdminService } from '../../../core/services/cobro-admin.service';
import { environment } from 'src/enviroments/enviroment';

interface NegocioMenu { id: number; nombre: string; tieneLogo: boolean; }
let negociosCache: { usuario: string; lista: NegocioMenu[] } | null = null;
let adminCache: { usuario: string; valor: boolean } | null = null;

let fotoCache: { clave: string; url: string } | null = null;
let fotoPersonaCache: { usuario: string; url: string } | null = null;

const CLAVE_HISTORIAL = 'pacta-busquedas';

function leerHistorial(): string[] {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE_HISTORIAL) || '[]');
    return Array.isArray(lista) ? lista.filter(x => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

interface ItemMenu {
  nombre: string;
  ruta: string;
  icono: string;
  opciones?: IsActiveMatchOptions;
}

// Ofertas queda marcada también en /ofertas/para-ti y con una búsqueda (?q=).
const COINCIDE_SUBRUTAS: IsActiveMatchOptions = { paths: 'subset', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' };
const COINCIDE_EXACTA: IsActiveMatchOptions = { paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' };

const ICONOS = {
  perfil: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  ofertas: 'M3 7h18v13H3zM8 7V4h8v3',
  postulaciones: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9',
  suscripcion: 'M2 7h20v12H2zM2 11h20',
  publicar: 'M12 5v14M5 12h14',
  trabajos: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M9 12h6M9 16h4',
  calificaciones: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z'
};

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive],
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss'
})
export class TopbarComponent implements OnInit {

  menuAbierto = false;
  busqueda = '';

  readonly coincideExacta = COINCIDE_EXACTA;
  private menuCache?: { empleado: boolean; items: ItemMenu[] };

  constructor(
    private chatEnVivo: ChatEnVivoService,
    private router: Router,
    private authService: AuthService,
    public temaService: TemaService,
    public trabajoService: TrabajoService,
    private empleadoService: EmpleadoService,
    private empleadorService: EmpleadorService,
    private cobroAdmin: CobroAdminService
  ) {}

  negocios = signal<NegocioMenu[]>([]);
  esAdmin = signal(false);

  private cargarNegocios(): void {
    const usuario = localStorage.getItem('idUsuario') || '';
    if (!this.authService.rolesDelToken().includes('ROLE_EMPLEADOR')) {
      this.negocios.set([]);
      return;
    }
    const aplicar = (lista: NegocioMenu[]) => {
      this.negocios.set(lista);
      // "negocio" sin id significa el primero: se fija para que todas las pantallas usen el mismo.
      if (this.authService.modo() === 'negocio' && lista.length) {
        this.authService.cambiarModo(lista[0].id);
      }
    };
    if (negociosCache && negociosCache.usuario === usuario) {
      aplicar(negociosCache.lista);
      return;
    }
    this.empleadorService.misNegocios().subscribe({
      next: r => { negociosCache = { usuario, lista: r.data || [] }; aplicar(negociosCache.lista); },
      error: () => aplicar([])
    });
  }

  private cargarAdmin(): void {
    const usuario = localStorage.getItem('idUsuario') || '';
    if (adminCache && adminCache.usuario === usuario) {
      this.esAdmin.set(adminCache.valor);
      return;
    }
    this.cobroAdmin.esAdmin().subscribe({
      next: v => { adminCache = { usuario, valor: v }; this.esAdmin.set(v); },
      error: () => this.esAdmin.set(false)
    });
  }

  get negocioActivo(): NegocioMenu | null {
    if (!this.authService.esModoNegocio()) return null;
    const id = this.authService.idNegocioActivo();
    return this.negocios().find(n => n.id === id) || this.negocios()[0] || null;
  }

  get nombreActual(): string {
    return this.negocioActivo?.nombre || 'Mi perfil personal';
  }

  cambiarA(modo: 'persona' | number): void {
    this.authService.cambiarModo(modo);
    fotoCache = null;
    this.menuCache = undefined;
    this.menuAbierto = false;
    this.cargarFoto();
    this.trabajoService.actualizarNoLeidos();
    const sinPerfilPersonal = modo === 'persona' && !this.authService.rolesDelToken().includes('ROLE_EMPLEADO');
    this.router.navigateByUrl(modo === 'persona' ? (sinPerfilPersonal ? '/empleado/crear-perfil' : '/empleado/perfil') : '/empleador/perfil');
  }

  logoNegocio(id: number): string {
    return `${environment.apiUrl}empleadores/perfil-publico/${id}/logo`;
  }

  crearNegocio(): void {
    this.ir('/empleador/crear-perfil');
  }

  fotoUrl = signal('');
  /** Foto del perfil personal, para el selector "Usar Pacta como" en cualquier modo. */
  fotoPersona = signal('');

  private cargarFotoPersona(): void {
    const usuario = localStorage.getItem('idUsuario') || '';
    if (fotoPersonaCache && fotoPersonaCache.usuario === usuario) {
      this.fotoPersona.set(fotoPersonaCache.url);
      return;
    }
    this.empleadoService.obtenerPerfil().subscribe({
      next: r => {
        const url = r.data?.fotoPerfil ? this.empleadoService.obtenerUrlFotoPerfilPublica(r.data.idEmpleado, r.data.fotoPerfil) : '';
        fotoPersonaCache = { usuario, url };
        this.fotoPersona.set(url);
      },
      error: () => { fotoPersonaCache = { usuario, url: '' }; this.fotoPersona.set(''); }
    });
  }

  private cargarFoto(): void {
    const clave = (localStorage.getItem('idUsuario') || '') + (this.esEmpleado ? 'e' : 'r' + this.authService.modo());
    if (fotoCache && fotoCache.clave === clave) {
      this.fotoUrl.set(fotoCache.url);
      return;
    }
    const guardar = (url: string) => {
      fotoCache = { clave, url };
      this.fotoUrl.set(url);
    };
    if (this.esEmpleado) {
      this.empleadoService.obtenerPerfil().subscribe({
        next: r => guardar(r.data?.fotoPerfil ? this.empleadoService.obtenerUrlFotoPerfilPublica(r.data.idEmpleado, r.data.fotoPerfil) : ''),
        error: () => guardar('')
      });
    } else {
      this.empleadorService.obtenerPerfil().subscribe({
        next: r => guardar(r.data?.logoEmpleador ? this.empleadorService.obtenerUrlLogoPublico(r.data.idEmpleador, r.data.logoEmpleador) : ''),
        error: () => guardar('')
      });
    }
  }

  fotoFallo(): void {
    this.fotoUrl.set('');
  }

  ngOnInit(): void {
    if (this.autenticado) {
      this.chatEnVivo.iniciar();
      this.trabajoService.actualizarNoLeidos();
      this.cargarNegocios();
      this.cargarFoto();
      if (this.authService.rolesDelToken().includes('ROLE_EMPLEADO')) this.cargarFotoPersona();
      this.cargarAdmin();
    }
  }

  get autenticado(): boolean {
    return this.authService.estaAutenticado();
  }

  get esEmpleado(): boolean {
    return this.authService.tieneRol('ROLE_EMPLEADO');
  }

  get inicio(): string {
    if (!this.autenticado) return '/ofertas';
    return this.esEmpleado ? '/empleado/perfil' : '/empleador/perfil';
  }

  get iniciales(): string {
    const email = localStorage.getItem('email') || '';
    return (email.slice(0, 2) || 'TP').toUpperCase();
  }

  get menu(): ItemMenu[] {
    const empleado = this.esEmpleado;

    if (!this.menuCache || this.menuCache.empleado !== empleado) {
      // se reconstruye al cambiar entre "Yo" y un negocio
      this.menuCache = { empleado, items: this.construirMenu(empleado) };
    }

    return this.menuCache.items;
  }

  private construirMenu(empleado: boolean): ItemMenu[] {
    if (empleado) {
      return [
        { nombre: 'Mi perfil', ruta: '/empleado/perfil', icono: ICONOS.perfil },
        { nombre: 'Ofertas', ruta: '/ofertas', icono: ICONOS.ofertas, opciones: COINCIDE_SUBRUTAS },
        { nombre: 'Postulaciones', ruta: '/empleado/mis-postulaciones', icono: ICONOS.postulaciones },
        { nombre: 'Trabajos', ruta: '/trabajos', icono: ICONOS.trabajos, opciones: COINCIDE_SUBRUTAS },
        { nombre: 'Calificaciones', ruta: '/calificaciones', icono: ICONOS.calificaciones }
      ];
    }

    return [
      { nombre: 'Mi perfil', ruta: '/empleador/perfil', icono: ICONOS.perfil },
      { nombre: 'Mis ofertas', ruta: '/empleador/mis-ofertas', icono: ICONOS.ofertas },
      { nombre: 'Publicar', ruta: '/empleador/ofertas/crear', icono: ICONOS.publicar },
      { nombre: 'Trabajos', ruta: '/trabajos', icono: ICONOS.trabajos, opciones: COINCIDE_SUBRUTAS },
      { nombre: 'Calificaciones', ruta: '/calificaciones', icono: ICONOS.calificaciones }
    ];
  }

  historial = signal<string[]>(leerHistorial());
  mostrarHistorial = signal(false);

  historialVisible(): string[] {
    const t = this.busqueda.trim().toLowerCase();
    return this.historial().filter(h => !t || h.toLowerCase().includes(t)).slice(0, 6);
  }

  abrirHistorial(): void {
    this.historial.set(leerHistorial());
    this.mostrarHistorial.set(true);
  }

  buscar(): void {
    const q = this.busqueda.trim();
    if (q) {
      this.guardarHistorial([q, ...this.historial().filter(h => h.toLowerCase() !== q.toLowerCase())].slice(0, 8));
    }
    this.mostrarHistorial.set(false);
    this.router.navigate(['/buscar'], { queryParams: q ? { q } : {} });
  }

  elegir(h: string): void {
    this.busqueda = h;
    this.buscar();
  }

  quitar(h: string, evento: Event): void {
    evento.stopPropagation();
    this.guardarHistorial(this.historial().filter(x => x !== h));
  }

  borrarHistorial(): void {
    this.guardarHistorial([]);
    this.mostrarHistorial.set(false);
  }

  private guardarHistorial(lista: string[]): void {
    this.historial.set(lista);
    try {
      localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(lista));
    } catch {
    }
  }

  toggleMenu(): void {
    this.menuAbierto = !this.menuAbierto;
  }

  irEditarCuenta(): void {
    this.ir('/cuenta/editar');
  }

  ir(ruta: string): void {
    this.menuAbierto = false;
    this.router.navigate([ruta]);
  }

  cerrarSesion(): void {
    this.chatEnVivo.detener();
    // El tema es una preferencia del navegador: se conserva al cerrar sesión.
    const tema = localStorage.getItem(CLAVE_TEMA);
    negociosCache = null;
    adminCache = null;
    fotoCache = null;
    fotoPersonaCache = null;
    localStorage.clear();
    if (tema) {
      localStorage.setItem(CLAVE_TEMA, tema);
    }
    this.menuAbierto = false;
    this.router.navigate(['/login']);
  }

  @HostListener('document:click', ['$event'])
  cerrarMenuSiClickFuera(event: MouseEvent): void {
    const target = event.target as HTMLElement;

    if (!target.closest('.yo')) {
      this.menuAbierto = false;
    }

    if (!target.closest('.buscador')) {
      this.mostrarHistorial.set(false);
    }
  }
}
