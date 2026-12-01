import { test, expect } from '../utils/fixtures';
import { AccountPage } from '../pages/AccountPage';
import { nuevoUsuario, flags } from '../utils/test-data';

/**
 * ESCENARIO 1 — Validación de registro y login
 * Casos negativos (seguros, no crean datos) + flujo feliz registro → logout → login
 * (este último solo corre con ALLOW_ACCOUNT_CREATION=true porque crea una cuenta real).
 * Cada caso adjunta capturas de sus pasos al reporte (fixture `evidencia`).
 */
test.describe('Escenario 1: Registro y Login', () => {
  let cuenta: AccountPage;

  test.beforeEach(async ({ page }) => {
    cuenta = new AccountPage(page);
    await cuenta.abrir();
  });

  test('1.1 Registro: los campos obligatorios bloquean el envío vacío', async ({ evidencia }) => {
    await cuenta.mostrarRegistro();
    await evidencia('Formulario de registro vacío');
    await cuenta.regButton.click();
    for (const campo of [
      cuenta.regDocumento, cuenta.regNombres, cuenta.regApellidos,
      cuenta.regEmail, cuenta.regPassword, cuenta.regPassword2, cuenta.regPrivacidad,
    ]) {
      expect(await cuenta.esCampoValido(campo)).toBe(false);
    }
    await expect(cuenta.registerForm).toBeVisible(); // no se envió el formulario
    await evidencia('Validación de campos obligatorios');
  });

  test('1.2 Registro: rechaza un correo con formato inválido', async ({ evidencia }) => {
    const u = nuevoUsuario();
    await cuenta.registrar({ ...u, email: 'correo-invalido' });
    expect(await cuenta.esCampoValido(cuenta.regEmail)).toBe(false);
    expect(await cuenta.mensajeValidacion(cuenta.regEmail)).not.toBe('');
    await expect(cuenta.registerForm).toBeVisible();
    await evidencia('Correo inválido rechazado');
  });

  test('1.3 Registro: exige aceptar el tratamiento de datos personales', async ({ evidencia }) => {
    const u = nuevoUsuario();
    await cuenta.registrar({ ...u, aceptarPrivacidad: false });
    expect(await cuenta.esCampoValido(cuenta.regPrivacidad)).toBe(false);
    await expect(cuenta.registerForm).toBeVisible();
    await evidencia('Autorización de datos obligatoria');
  });

  // 1.4 y 1.5 validan en vivo (sin pulsar "Registrarme") para no arriesgar la creación de una cuenta real.
  test('1.4 Registro: avisa cuando las contraseñas no coinciden', async ({ evidencia }) => {
    const u = nuevoUsuario();
    await cuenta.mostrarRegistro();
    await cuenta.regPassword.fill(u.password);
    await cuenta.regPassword2.fill(u.password + 'X');
    await expect(cuenta.passwordMensaje).toHaveText('Las contraseñas no coinciden.');
    await evidencia('Aviso de contraseñas distintas');

    await cuenta.regPassword2.fill(u.password);
    await expect(cuenta.passwordMensaje).toHaveText('');
    await evidencia('Aviso desaparece al corregir');
  });

  test('1.5 Registro: exige contraseña de mínimo 8 caracteres', async ({ evidencia }) => {
    await cuenta.mostrarRegistro();
    await cuenta.regPassword.fill('Ab1!');
    await expect(cuenta.passwordMensaje).toHaveText('La contraseña debe tener al menos 8 caracteres.');
    await evidencia('Aviso de longitud mínima');
  });

  test('1.6 Login: credenciales inválidas muestran error y no inician sesión', async ({ evidencia }) => {
    await evidencia('Formulario de login');
    // El usuario de login es el número de cédula (el campo solo admite dígitos)
    await cuenta.login(`9${Date.now()}`.slice(0, 10), 'ClaveIncorrecta123!');
    await expect(cuenta.errorNotice).toBeVisible();
    await cuenta.expectSesionCerrada();
    await evidencia('Error de credenciales inválidas');
  });

  test('1.7 Login: campos vacíos bloquean el envío', async ({ evidencia }) => {
    await cuenta.loginButton.click();
    expect(await cuenta.esCampoValido(cuenta.loginUser)).toBe(false);
    expect(await cuenta.esCampoValido(cuenta.loginPassword)).toBe(false);
    await evidencia('Validación de login vacío');
  });

  test('1.8 Flujo feliz: registro → cierre de sesión → login', async ({ evidencia }) => {
    test.skip(!flags.crearCuenta, 'Crea una cuenta real: activar con ALLOW_ACCOUNT_CREATION=true');
    const u = nuevoUsuario();

    await test.step('Registrar usuario nuevo', async () => {
      await cuenta.registrar(u);
      await cuenta.expectSesionIniciada();
      await evidencia('Cuenta creada con sesión iniciada');
    });
    await test.step('Cerrar sesión', async () => {
      await cuenta.logout();
      await cuenta.goto('/mi-cuenta/');
      await cuenta.expectSesionCerrada();
      await evidencia('Sesión cerrada');
    });
    await test.step('Iniciar sesión con el usuario creado', async () => {
      await cuenta.login(u.documento, u.password);
      await cuenta.expectSesionIniciada();
      await evidencia('Login exitoso');
    });
  });

  test('1.9 Login con usuario existente (TEST_USER/TEST_PASSWORD)', async ({ evidencia }) => {
    const user = process.env.TEST_USER, pass = process.env.TEST_PASSWORD;
    test.skip(!user || !pass, 'Definir TEST_USER y TEST_PASSWORD en .env');
    await cuenta.login(user!, pass!);
    await cuenta.expectSesionIniciada();
    await evidencia('Login exitoso');
    await cuenta.logout();
    await evidencia('Sesión cerrada');
  });
});
