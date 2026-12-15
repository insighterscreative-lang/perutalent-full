import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, of, shareReplay } from 'rxjs';
import { environment } from 'src/enviroments/enviroment';

@Injectable({ providedIn: 'root' })
export class ArchivoService {

  private cache = new Map<string, Observable<string>>();

  constructor(private http: HttpClient) {}

  url(ruta: string): Observable<string> {
    if (!ruta) return of('');
    let obs = this.cache.get(ruta);
    if (!obs) {
      obs = this.http.get(`${environment.apiUrl}${ruta}`, { responseType: 'blob' }).pipe(
        map(blob => URL.createObjectURL(blob)),
        shareReplay(1)
      );
      this.cache.set(ruta, obs);
    }
    return obs;
  }

  olvidar(ruta: string): void {
    this.cache.delete(ruta);
  }

  abrir(ruta: string, nombre?: string): void {
    const ventana = window.open('', '_blank');
    this.url(ruta).subscribe({
      next: enlace => {
        if (ventana) {
          ventana.location.href = enlace;
        } else {
          const a = document.createElement('a');
          a.href = enlace;
          a.download = nombre || 'archivo';
          a.click();
        }
      },
      error: () => ventana?.close()
    });
  }

  descargar(ruta: string, nombre: string): void {
    this.url(ruta).subscribe(enlace => {
      const a = document.createElement('a');
      a.href = enlace;
      a.download = nombre || 'archivo';
      a.click();
    });
  }
}
