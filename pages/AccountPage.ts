import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class AccountPage extends BasePage {
  readonly loginForm: Locator;
  readonly loginUser: Locator;
  readonly loginPassword: Locator;
  readonly loginButton: Locator;

  readonly registerForm: Locator;
  readonly regDocumento: Locator;
  readonly regNombres: Locator;
  readonly regApellidos: Locator;
  readonly regEmail: Locator;
  readonly regPassword: Locator;
  readonly regPassword2: Locator;
  readonly regPrivacidad: Locator;
  readonly regButton: Locator;
  readonly passwordMensaje: Locator;

  readonly errorNotice: Locator;
  readonly accountNav: Locator;
  readonly logoutLink: Locator;

  constructor(page: Page) {
    super(page);
    this.loginForm = page.locator('form:has(button[name="login"])');
    this.loginUser = page.locator('#username');
    this.loginPassword = page.locator('#password');
    this.loginButton = page.locator('button[name="login"]');

    this.registerForm = page.locator('#form-register');
    this.regDocumento = page.locator('#reg_username');
    this.regNombres = page.locator('#first_name');
    this.regApellidos = page.locator('#last_name');
    this.regEmail = page.locator('#reg_email');
    this.regPassword = page.locator('#reg_password');
    this.regPassword2 = page.locator('#reg_password2');
    this.regPrivacidad = page.locator('#privacy_policy_reg');
    this.regButton = page.locator('button[name="register"]');
    this.passwordMensaje = page.locator('#password-match-message');

    this.errorNotice = page.locator('.woocommerce-error, ul[role="alert"]').first();
    this.accountNav = page.locator('.woocommerce-MyAccount-navigation, .woocommerce-MyAccount-content').first();
    this.logoutLink = page.locator('a[href*="customer-logout"]').first();
  }

  async abrir() {
    await this.goto('/mi-cuenta/');
    await expect(this.loginForm).toBeVisible();
  }

  /** El formulario de registro está oculto hasta pulsar "¿Eres nuevo? Regístrate". */
  async mostrarRegistro() {
    await this.page.locator('#show_register').click();
    await expect(this.registerForm).toBeVisible();
  }

  async login(usuario: string, password: string) {
    await this.loginUser.fill(usuario);
    await this.loginPassword.fill(password);
    await this.loginButton.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async registrar(d: {
    documento: string; nombres: string; apellidos: string; email: string;
    password: string; password2?: string; aceptarPrivacidad?: boolean;
  }) {
    if (!(await this.registerForm.isVisible())) await this.mostrarRegistro();
    await this.regDocumento.fill(d.documento);
    await this.regNombres.fill(d.nombres);
    await this.regApellidos.fill(d.apellidos);
    await this.regEmail.fill(d.email);
    await this.regPassword.fill(d.password);
    await this.regPassword2.fill(d.password2 ?? d.password);
    if (d.aceptarPrivacidad ?? true) await this.regPrivacidad.check();
    await this.regButton.click();
  }

  /** Devuelve el mensaje de validación nativo del navegador (HTML5) de un campo. */
  async mensajeValidacion(campo: Locator) {
    return campo.evaluate((el: HTMLInputElement) => el.validationMessage);
  }

  async esCampoValido(campo: Locator) {
    return campo.evaluate((el: HTMLInputElement) => el.checkValidity());
  }

  async logout() {
    await this.goto('/mi-cuenta/');
    await this.logoutLink.click();
    // WooCommerce puede pedir confirmación de cierre de sesión
    const confirmar = this.page.locator('.woocommerce-info a[href*="customer-logout"], a:has-text("Confirmar")');
    if (await confirmar.first().isVisible({ timeout: 3_000 }).catch(() => false)) {
      await confirmar.first().click();
    }
    await this.page.waitForLoadState('domcontentloaded');
  }

  async expectSesionIniciada() {
    await expect(this.logoutLink).toBeAttached();
    await expect(this.loginForm).toHaveCount(0);
  }

  async expectSesionCerrada() {
    await expect(this.loginForm).toBeVisible();
  }
}
