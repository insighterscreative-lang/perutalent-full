import { Injectable, NgZone } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { Contrato } from './contrato.service';
import { SuscripcionService } from './suscripcion';

declare global {
  interface Window {
    CulqiCheckout: any;
  }
}

/**
 * Obtiene el token de tarjeta con Culqi Checkout para pagar un contrato.
 * En la app de pruebas (pago simulado) solo pide confirmación.
 */
@Injectable({ providedIn: 'root' })
export class PagoContratoService {

  constructor(private suscripciones: SuscripcionService, private zone: NgZone) {}

  async obtenerToken(c: Contrato): Promise<string | null> {
    if (c.pagoSimulado) {
      if (!confirm('Pago de prueba por S/ ' + c.monto + '. En la app real se paga con tarjeta. ¿Continuar?')) {
        throw new Error('cancelado');
      }
      return null;
    }

    const config = await firstValueFrom(this.suscripciones.obtenerConfigCulqi());
    if (!config?.enabled || !config.publicKey) {
      throw new Error('Los pagos con tarjeta aún no están disponibles.');
    }
    await this.cargarScript();

    return new Promise<string>((resolve, reject) => {
      const paymentMethods = { tarjeta: true, yape: false, billetera: false, bancaMovil: false, agente: false, cuotealo: false };
      const checkout = new window.CulqiCheckout(config.publicKey, {
        settings: { title: 'Pacta ' + c.codigo, currency: 'PEN', amount: Math.round(c.monto * 100) },
        client: { email: localStorage.getItem('email') || '' },
        options: { lang: 'es', installments: false, modal: true, paymentMethods, paymentMethodsSort: Object.keys(paymentMethods) },
        appearance: {
          theme: 'default',
          menuType: 'sidebar',
          buttonCardPayText: 'Pagar',
          defaultStyle: { buttonBackground: '#08A35F', buttonTextColor: '#ffffff', priceColor: '#05264B' }
        }
      });
      checkout.culqi = () => {
        this.zone.run(() => {
          if (checkout?.token?.id) {
            const id = checkout.token.id;
            checkout.close();
            resolve(id);
            return;
          }
          reject(new Error('No pudimos validar la tarjeta. Revísala e inténtalo de nuevo.'));
        });
      };
      checkout.open();
    });
  }

  private cargarScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.CulqiCheckout) { resolve(); return; }
      const existente = document.getElementById('culqi-checkout-custom-script');
      if (existente) {
        existente.addEventListener('load', () => resolve(), { once: true });
        existente.addEventListener('error', () => reject(new Error('No se pudo abrir el pago.')), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.id = 'culqi-checkout-custom-script';
      script.src = 'https://js.culqi.com/checkout-js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('No se pudo abrir el pago.'));
      document.body.appendChild(script);
    });
  }
}
