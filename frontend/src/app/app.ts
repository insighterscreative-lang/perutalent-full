import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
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
}