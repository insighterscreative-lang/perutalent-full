import { Injectable, signal } from '@angular/core';

export type Tema = 'claro' | 'oscuro';

export const CLAVE_TEMA = 'perutalent-tema';

/**
 * Controla el modo claro u oscuro de toda la app.
 *
 * La elección se guarda en el navegador y manda sobre el modo oscuro
 * forzado de navegadores como Opera GX o Chrome: la página declara su
 * propio esquema de color ("only light" o "dark") y el navegador deja
 * de oscurecerla por su cuenta.
 */
@Injectable({ providedIn: 'root' })
export class TemaService {

  readonly tema = signal<Tema>(this.leerGuardado());

  constructor() {
    this.aplicar(this.tema());
  }

  get esOscuro(): boolean {
    return this.tema() === 'oscuro';
  }

  alternar(): void {
    this.cambiar(this.esOscuro ? 'claro' : 'oscuro');
  }

  cambiar(tema: Tema): void {
    this.tema.set(tema);
    this.guardar(tema);
    this.aplicar(tema);
  }

  private leerGuardado(): Tema {
    try {
      return localStorage.getItem(CLAVE_TEMA) === 'oscuro' ? 'oscuro' : 'claro';
    } catch {
      return 'claro';
    }
  }

  private guardar(tema: Tema): void {
    try {
      localStorage.setItem(CLAVE_TEMA, tema);
    } catch {
      // Sin almacenamiento disponible: el tema solo dura esta visita.
    }
  }

  private aplicar(tema: Tema): void {
    const raiz = document.documentElement;
    const oscuro = tema === 'oscuro';

    raiz.setAttribute('data-tema', tema);
    raiz.style.colorScheme = oscuro ? 'dark' : 'only light';

    const meta = document.querySelector('meta[name="color-scheme"]');
    meta?.setAttribute('content', oscuro ? 'dark' : 'only light');
  }
}
