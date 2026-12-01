import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  readonly items: Locator;
  readonly finalizarCompra: Locator;
  readonly carritoVacio: Locator;

  constructor(page: Page) {
    super(page);
    this.items = page.locator('.woocommerce-cart-form .cart_item');
    this.finalizarCompra = page.locator('a[href*="/finalizar-compra"]').filter({ hasText: /finalizar compra/i }).first();
    this.carritoVacio = page.locator('.cart-empty, .wc-empty-cart-message').first();
  }

  async abrir() {
    await this.goto('/carrito/');
  }

  item(nombre: string) {
    return this.items.filter({ hasText: nombre });
  }

  async irAFinalizarCompra() {
    await this.finalizarCompra.click();
    await expect(this.page).toHaveURL(/finalizar-compra/);
  }
}
