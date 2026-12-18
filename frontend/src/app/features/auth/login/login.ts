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

        this.authService.guardarSesion(res.data);
        this.loading = false;
        this.router.navigate([this.authService.esModoNegocio() ? '/empleador/perfil' : '/empleado/perfil']);
      },
      error: (err: any) => {

        this.loading = false;
        this.error = err.error?.message || 'Credenciales inválidas';

        this.cdr.detectChanges();
      }
    });
  }
}
