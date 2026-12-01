import { Page, Locator } from '@playwright/test';

export class BasePage {
  readonly cartCount: Locator;

  constructor(protected readonly page: Page) {
    this.cartCount = page.locator('header .cart-contents-count').first();
  }

  async goto(path: string) {
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
    await this.rechazarCookies();
  }

  /** Cierra el banner de Cookie-Script eligiendo la opción más privada. */
  async rechazarCookies() {
    const reject = this.page.locator('#cookiescript_reject');
    try {
      await reject.waitFor({ state: 'visible', timeout: 5_000 });
      await reject.click();
      await reject.waitFor({ state: 'hidden', timeout: 5_000 });
    } catch {
      /* el banner no apareció (ya aceptado/rechazado) */
    }
  }
}
