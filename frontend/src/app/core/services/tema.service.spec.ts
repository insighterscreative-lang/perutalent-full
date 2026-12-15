import { TestBed } from '@angular/core/testing';

import { CLAVE_TEMA, TemaService } from './tema.service';

describe('TemaService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-tema');
  });

  it('abre en modo claro por defecto y bloquea el oscurecido del navegador', () => {
    const servicio = TestBed.inject(TemaService);

    expect(servicio.esOscuro).toBe(false);
    expect(document.documentElement.getAttribute('data-tema')).toBe('claro');
    expect(document.documentElement.style.colorScheme).toBe('only light');
  });

  it('alterna a oscuro y guarda la elección', () => {
    const servicio = TestBed.inject(TemaService);

    servicio.alternar();

    expect(servicio.esOscuro).toBe(true);
    expect(localStorage.getItem(CLAVE_TEMA)).toBe('oscuro');
    expect(document.documentElement.getAttribute('data-tema')).toBe('oscuro');
  });

  it('recuerda el modo oscuro guardado', () => {
    localStorage.setItem(CLAVE_TEMA, 'oscuro');

    const servicio = TestBed.inject(TemaService);

    expect(servicio.esOscuro).toBe(true);
  });
});
