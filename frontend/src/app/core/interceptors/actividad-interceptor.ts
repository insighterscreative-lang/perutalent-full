import { HttpInterceptorFn } from '@angular/common/http';
import { signal } from '@angular/core';
import { finalize } from 'rxjs';

/** Pedidos de datos al servidor que aún no terminan. Los archivos (videos, fotos, PDF) no cuentan: pueden ser pesados. */
export const pedidosPendientes = signal(0);

export const actividadInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.responseType === 'blob' || req.responseType === 'arraybuffer') return next(req);
  pedidosPendientes.update(n => n + 1);
  return next(req).pipe(finalize(() => pedidosPendientes.update(n => Math.max(0, n - 1))));
};
