import { HttpInterceptorFn } from '@angular/common/http';
import { signal } from '@angular/core';
import { finalize } from 'rxjs';

/** Pedidos al servidor que aún no terminan (datos e imágenes de la pantalla). */
export const pedidosPendientes = signal(0);

export const actividadInterceptor: HttpInterceptorFn = (req, next) => {
  pedidosPendientes.update(n => n + 1);
  return next(req).pipe(finalize(() => pedidosPendientes.update(n => Math.max(0, n - 1))));
};
