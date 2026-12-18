import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {

  email: string = '';
  password: string = '';

  loading: boolean = false;
  error: string = '';
  verClave = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  login(): void {
    this.error = '';
    this.loading = true;

    this.authService.login({
      email: this.email,
      password: this.password
    }).subscribe({
      next: (res: any) => {
        console.log('LOGIN RESPONSE:', res);

        this.authService.guardarSesion(res.data);
        this.loading = false;
        this.router.navigate([this.authService.esModoNegocio() ? '/empleador/perfil' : '/empleado/perfil']);
      },
      error: (err: any) => {
        console.error('LOGIN ERROR', err);

        this.loading = false;
        this.error = err.error?.message || 'Credenciales inválidas';

        this.cdr.detectChanges();
      }
    });
  }

  private tokenTieneRol(token: string, rol: string): boolean {
    try {
      const payloadBase64 = token.split('.')[1];
      const payloadJson = atob(payloadBase64);
      const payload = JSON.parse(payloadJson);

      return Array.isArray(payload.roles) && payload.roles.includes(rol);
    } catch (error) {
      console.error('Error leyendo roles del token:', error);
      return false;
    }
  }
}
