import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';

import { AuthService } from '../services/auth';

@Injectable({
  providedIn: 'root'
})
export class OfertasPublicasGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(): boolean {
    if (!this.authService.obtenerToken()) {
      return true;
    }

    if (this.authService.tieneRol('ROLE_EMPLEADO')) {
      return true;
    }

    if (this.authService.tieneRol('ROLE_EMPLEADOR')) {
      this.router.navigate(['/empleador/perfil']);
      return false;
    }

    this.router.navigate(['/login']);
    return false;
  }
}
