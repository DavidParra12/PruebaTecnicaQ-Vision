import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

type DatosComprador = {
  tipoDocumento: string; documento: string; nombres: string; apellidos: string; genero: string;
  email: string; telefono: string; departamento: string; ciudad: string; direccion: string;
};

export class CheckoutPage extends BasePage {
  readonly form: Locator;
  readonly resumen: Locator;
  readonly metodoWompi: Locator;
  readonly terminos: Locator;
  readonly realizarPedido: Locator;
  readonly errores: Locator;

  constructor(page: Page) {
    super(page);
    this.form = page.locator('form.checkout');
    this.resumen = page.locator('#order_review, .woocommerce-checkout-review-order').first();
    this.metodoWompi = page.locator('input[name="payment_method"][value="wompi"]');
    this.terminos = page.locator('#terms');
    this.realizarPedido = page.locator('#place_order');
    this.errores = page.locator('.woocommerce-NoticeGroup-checkout .woocommerce-error, .woocommerce-error').first();
  }

  /** Los selects de país/departamento/ciudad usan select2: se fija el valor y se dispara 'change'. */
  private async seleccionarSelect2(id: string, valor: string) {
    await this.page.locator(`#${id}`).evaluate((el, v) => {
      const $ = (window as any).jQuery;
      $(el).val(v).trigger('change');
    }, valor);
  }

  private async esperarCheckoutActualizado() {
    // WooCommerce bloquea el formulario (.blockUI) mientras recalcula con AJAX
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await expect(this.page.locator('.blockUI.blockOverlay')).toHaveCount(0, { timeout: 30_000 });
  }

  async completarFacturacion(d: DatosComprador) {
    await this.page.selectOption('#billing_tipo_documento', d.tipoDocumento);
    await this.page.fill('#billing_user_login', d.documento);
    await this.page.fill('#billing_first_name', d.nombres);
    await this.page.fill('#billing_last_name', d.apellidos);
    await this.page.selectOption('#billing_gender', d.genero);
    await this.page.fill('#billing_email', d.email);
    await this.page.fill('#billing_phone', d.telefono);

    await expect(this.page.locator('#billing_country')).toHaveValue('CO');
    await this.seleccionarSelect2('billing_state', d.departamento);
    // las ciudades se cargan por AJAX según el departamento
    await expect(this.page.locator(`#billing_city option[value="${d.ciudad}"]`)).toBeAttached({ timeout: 20_000 });
    await this.seleccionarSelect2('billing_city', d.ciudad);
    await this.page.fill('#billing_address_1', d.direccion);
    await this.esperarCheckoutActualizado();
  }

  async seleccionarWompiYAceptarTerminos() {
    await expect(this.metodoWompi).toBeAttached({ timeout: 30_000 });
    await this.metodoWompi.check({ force: true });
    await this.terminos.check({ force: true });
    await expect(this.terminos).toBeChecked();
  }
}
