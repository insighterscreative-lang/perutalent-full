import { Routes } from '@angular/router';

import { AuthGuard } from './core/guards/auth-guard';
import { NoAuthGuard } from './core/guards/no-auth-guard';
import { RoleGuard } from './core/guards/role-guard';
import { OfertasPublicasGuard } from './core/guards/ofertas-publicas-guard';

export const routes: Routes = [

  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login').then(m => m.Login),
    canActivate: [NoAuthGuard]
  },

  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register').then(m => m.Register),
    canActivate: [NoAuthGuard]
  },

  {
    path: 'recuperar-password',
    loadComponent: () => import('./features/auth/recuperar-password/recuperar-password').then(m => m.RecuperarPasswordComponent),
    canActivate: [NoAuthGuard]
  },

  {
    path: 'empleado/perfil',
    loadComponent: () => import('./features/empleado/perfil-empleado/perfil-empleado').then(m => m.PerfilEmpleadoComponent),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADO']
    }
  },

  {
    path: 'empleado/perfil-publico/:idEmpleado',
    loadComponent: () => import('./features/empleado/perfil-empleado-publico/perfil-empleado-publico').then(m => m.PerfilEmpleadoPublicoComponent)
  },

  {
    path: 'empleado/crear-perfil',
    loadComponent: () => import('./features/empleado/crear-perfil-empleado/crear-perfil-empleado').then(m => m.CrearPerfilEmpleadoComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'empleado/editar-perfil',
    loadComponent: () => import('./features/empleado/editar-perfil-empleado/editar-perfil-empleado').then(m => m.EditarPerfilEmpleadoComponent),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADO']
    }
  },

  {
    path: 'empleador/perfil',
    loadComponent: () => import('./features/empleador/perfil-empleador/perfil-empleador').then(m => m.PerfilEmpleadorComponent),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADOR']
    }
  },

  {
    path: 'empleador/perfil-publico/:idEmpleador',
    loadComponent: () => import('./features/empleador/perfil-empleador-publico/perfil-empleador-publico').then(m => m.PerfilEmpleadorPublicoComponent),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADO', 'ROLE_EMPLEADOR']
    }
  },

  {
    path: 'empleador/crear-perfil',
    loadComponent: () => import('./features/empleador/crear-perfil-empleador/crear-perfil-empleador').then(m => m.CrearPerfilEmpleadorComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'empleador/editar-perfil',
    loadComponent: () => import('./features/empleador/editar-perfil-empleador/editar-perfil-empleador').then(m => m.EditarPerfilEmpleadorComponent),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADOR']
    }
  },

  {
    path: 'empleador/mis-ofertas',
    loadComponent: () => import('./features/empleador/mis-ofertas-empleador/mis-ofertas-empleador').then(m => m.MisOfertasEmpleadorComponent),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADOR']
    }
  },

  {
    path: 'empleador/ofertas/crear',
    loadComponent: () => import('./features/ofertas/crear-oferta/crear-oferta').then(m => m.CrearOferta),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADOR']
    }
  },

  {
    path: 'empleador/ofertas/editar/:id',
    loadComponent: () => import('./features/ofertas/crear-oferta/crear-oferta').then(m => m.CrearOferta),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADOR']
    }
  },

  {
    path: 'ofertas',
    loadComponent: () => import('./features/ofertas/ofertas').then(m => m.OfertasComponent),
    canActivate: [OfertasPublicasGuard],
    data: {
      modo: 'general'
    }
  },

  {
    path: 'ofertas/para-ti',
    loadComponent: () => import('./features/ofertas/ofertas').then(m => m.OfertasComponent),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADO'],
      modo: 'para-ti'
    }
  },

  {
    path: 'empleado/mis-postulaciones',
    loadComponent: () => import('./features/postulaciones/mis-postulaciones/mis-postulaciones').then(m => m.MisPostulacionesComponent),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADO']
    }
  },

  {
    path: 'postulaciones/ofertas/:id/postular',
    loadComponent: () => import('./features/postulaciones/postular-oferta/postular-oferta').then(m => m.PostularOfertaComponent),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADO']
    }
  },

  {
    path: 'postulaciones/ofertas/:id/postulantes',
    loadComponent: () => import('./features/postulaciones/postulantes-oferta/postulantes-oferta').then(m => m.PostulantesOfertaComponent),
    canActivate: [RoleGuard],
    data: {
      roles: ['ROLE_EMPLEADOR']
    }
  },

  {
    path: 'cuenta/editar',
    loadComponent: () => import('./features/cuenta/editar-cuenta/editar-cuenta').then(m => m.EditarCuentaComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'suscripciones',
    loadComponent: () => import('./features/suscripciones/suscripciones/suscripciones').then(m => m.SuscripcionesComponent)
  },

  {
    path: 'terminos-condiciones',
    loadComponent: () => import('./features/legal/terminos-condiciones/terminos-condiciones').then(m => m.TerminosCondicionesComponent)
  },

  {
    path: 'politica-privacidad',
    loadComponent: () => import('./features/legal/politica-privacidad/politica-privacidad').then(m => m.PoliticaPrivacidadComponent)
  },

  {
    path: 'politica-devoluciones',
    loadComponent: () => import('./features/legal/politica-devoluciones/politica-devoluciones').then(m => m.PoliticaDevolucionesComponent)
  },

  {
    path: 'libro-reclamaciones',
    loadComponent: () => import('./features/legal/libro-reclamaciones/libro-reclamaciones').then(m => m.LibroReclamacionesComponent)
  },

  {
    path: 'reportar-problema',
    loadComponent: () => import('./features/soporte/reportar-problema/reportar-problema').then(m => m.ReportarProblemaComponent)
  },

  {
    path: 'trabajos',
    loadComponent: () => import('./features/trabajos/trabajos').then(m => m.TrabajosComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'trabajos/:idPostulacion',
    loadComponent: () => import('./features/trabajos/trabajos').then(m => m.TrabajosComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'calificaciones',
    loadComponent: () => import('./features/calificaciones/calificaciones').then(m => m.CalificacionesComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'pagos',
    loadComponent: () => import('./features/pagos/pagos').then(m => m.PagosComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'contratos/:id',
    loadComponent: () => import('./features/contrato/contrato').then(m => m.ContratoComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'cobros',
    loadComponent: () => import('./features/cobros/cobros').then(m => m.CobrosComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'admin',
    loadComponent: () => import('./features/admin/admin').then(m => m.AdminComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'buscar',
    loadComponent: () => import('./features/buscar/buscar').then(m => m.BuscarComponent)
  },

  {
    path: '',
    redirectTo: 'ofertas',
    pathMatch: 'full'
  },

  {
    path: '**',
    redirectTo: 'login'
  }
];