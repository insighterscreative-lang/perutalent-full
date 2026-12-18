import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const esRutaPublica =
    req.url.includes('/usuarios/login') ||
    req.url.includes('/usuarios/registro') ||
    req.url.includes('/usuarios/password/') ||
    req.url.includes('/reclamos') ||
    req.url.includes('/catalogos/') ||
    req.url.includes('/filtros/ofertas');

  if (esRutaPublica) {
    return next(req);
  }

  const token = localStorage.getItem('token');

  if (token) {
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    // Negocio con el que la persona está actuando (cuenta única con varios negocios).
    const modo = localStorage.getItem('pacta-modo');
    if (modo && /^\d+$/.test(modo)) {
      headers['X-Negocio'] = modo;
    }
    const cloned = req.clone({ setHeaders: headers });

    return next(cloned);
  }

  return next(req);
};