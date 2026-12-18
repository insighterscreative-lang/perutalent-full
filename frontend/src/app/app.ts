import { Component, inject, signal } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet } from '@angular/router';
import { FooterComponent } from './shared/components/footer/footer';
import { TemaService } from './core/services/tema.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, FooterComponent],
  templateUrl: './app.html'
})
export class App {
  // Aplica el tema guardado (claro u oscuro) en toda la app desde el inicio.
  private readonly tema = inject(TemaService);

  /** Logo gris en el contenido cuando una pestaña tarda en abrir. */
  readonly navegando = signal(false);
  private espera?: ReturnType<typeof setTimeout>;
  private primera = true;

  constructor() {
    inject(Router).events.subscribe(e => {
      if (e instanceof NavigationStart) {
        clearTimeout(this.espera);
        // Solo si tarda: con buena conexión no parpadea.
        if (!this.primera) this.espera = setTimeout(() => this.navegando.set(true), 300);
      } else if (e instanceof NavigationEnd || e instanceof NavigationCancel || e instanceof NavigationError) {
        clearTimeout(this.espera);
        this.navegando.set(false);
        if (this.primera) {
          this.primera = false;
          this.quitarPantallaInicial();
        }
      }
    });
  }

  /** La pantalla azul del inicio se va cuando la primera pantalla está lista. */
  private quitarPantallaInicial(): void {
    const splash = document.getElementById('pt-splash');
    if (!splash) return;
    splash.classList.add('listo');
    setTimeout(() => splash.remove(), 500);
  }
}
