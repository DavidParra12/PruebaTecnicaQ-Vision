import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export type Variacion = { talla: string; enStock: boolean; maxQty: number | string; id: number };

export class ProductPage extends BasePage {
  readonly titulo: Locator;
  readonly precio: Locator;
  readonly form: Locator;
  readonly addToCart: Locator;
  readonly mensajeExito: Locator;

  // Modal de reserva (producto agotado) - Forminator
  readonly modalReserva: Locator;
  readonly reservaNombre: Locator;
  readonly reservaEmail: Locator;
  readonly reservaTelefono: Locator;
  readonly reservaDocumento: Locator;
  readonly reservaTalla: Locator;
  readonly reservaReferencia: Locator;
  readonly reservaProducto: Locator;
  readonly reservaEnviar: Locator;
  readonly reservaCerrar: Locator;
  readonly reservaErrores: Locator;
  readonly reservaRespuesta: Locator;

  constructor(page: Page) {
    super(page);
    this.titulo = page.locator('h1').first();
    this.precio = page.locator('.summary .price, .price').first();
    this.form = page.locator('form.variations_form');
    this.addToCart = page.locator('form.variations_form .single_add_to_cart_button');
    this.mensajeExito = page.locator('.woocommerce-message').first();

    this.modalReserva = page.locator('.modal-reserva');
    const m = this.modalReserva;
    this.reservaNombre = m.locator('input[name="name-1"]');
    this.reservaEmail = m.locator('input[name="email-1"]');
    this.reservaTelefono = m.locator('input[name="phone-1"]');
    this.reservaDocumento = m.locator('input[name="text-1"]');
    this.reservaTalla = m.locator('input[name="text-3"]');
    this.reservaReferencia = m.locator('input[name="text-2"]');
    this.reservaProducto = m.locator('input[name="hidden-1"]');
    this.reservaEnviar = m.locator('button.btn-reservas');
    this.reservaCerrar = m.locator('#close-modal');
    this.reservaErrores = m.locator('.forminator-error-message');
    this.reservaRespuesta = m.locator('.forminator-response-message');
  }

  async abrir(url: string) {
    await this.goto(url);
    await expect(this.titulo).toBeVisible();
  }

  /** Lee las variaciones (tallas) desde el atributo data-product_variations de WooCommerce. */
  async variaciones(): Promise<Variacion[]> {
    if ((await this.form.count()) === 0) return [];
    return this.form.evaluate((f: HTMLFormElement) => {
      const raw = f.dataset.product_variations;
      if (!raw || raw === 'false') return [];
      return JSON.parse(raw).map((v: any) => ({
        talla: v.attributes.attribute_pa_talla,
        enStock: v.is_in_stock,
        maxQty: v.max_qty,
        id: v.variation_id,
      }));
    });
  }

  botonTalla(talla: string) {
    return this.page.locator(`.variation-button[data-attribute_name="attribute_pa_talla"][data-value="${talla}"]`);
  }

  async seleccionarTalla(talla: string) {
    await this.botonTalla(talla).click();
  }

  async agregarAlCarrito() {
    await expect(this.addToCart).toBeEnabled();
    await expect(this.addToCart).not.toHaveClass(/disabled/);
    await this.addToCart.click();
    await this.page.waitForLoadState('domcontentloaded');
  }
}
