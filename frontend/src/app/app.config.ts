import { PreloadAllModules, provideRouter, withInMemoryScrolling, withNavigationErrorHandler, withPreloading } from '@angular/router';
import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './core/interceptors/auth-interceptor';
import { actividadInterceptor } from './core/interceptors/actividad-interceptor';

export const appConfig = {
  providers: [
    provideRouter(
      routes,
      // Las pantallas se descargan en segundo plano apenas carga la página: abrir una pestaña es inmediato.
      withPreloading(PreloadAllModules),
      withInMemoryScrolling({
        scrollPositionRestoration: 'top',
        anchorScrolling: 'enabled'
      }),
      // Tras un deploy, una pestaña abierta desde antes pide pantallas que ya no existen: se recarga una vez.
      withNavigationErrorHandler(e => {
        const texto = String((e.error as Error)?.message || e.error);
        if (!/dynamically imported module|Importing a module script failed|ChunkLoadError|error loading dynamically/i.test(texto)) return;
        const clave = 'pacta-recarga';
        const ultima = Number(sessionStorage.getItem(clave) || 0);
        if (Date.now() - ultima < 10000) return;
        sessionStorage.setItem(clave, String(Date.now()));
        location.assign(e.url);
      })
    ),
    provideHttpClient(
      withInterceptors([actividadInterceptor, authInterceptor])
    )
  ]
};