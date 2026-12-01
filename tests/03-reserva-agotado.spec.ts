import { test, expect } from '../utils/fixtures';
import { ProductPage } from '../pages/ProductPage';
import { buscarProducto, tallaAgotada } from '../utils/product-finder';
import { reservante, flags } from '../utils/test-data';

/**
 * ESCENARIO 3 — Reserva de un producto agotado
 * Al elegir una talla sin stock el sitio no deja comprar y abre un modal de reserva (Forminator)
 * con la talla y referencia precargadas.
 * Cada paso adjunta una captura al reporte (fixture `evidencia`).
 */
test.describe('Escenario 3: Reserva de producto agotado', () => {
  let producto: ProductPage;
  let elegido: Awaited<ReturnType<typeof buscarProducto>>;

  test.beforeEach(async ({ page, evidencia }) => {
    producto = new ProductPage(page);
    await producto.goto('/');
    elegido = await buscarProducto(page, tallaAgotada);
    test.info().annotations.push({ type: 'producto', description: `${elegido.nombre} — talla agotada ${elegido.variacion.talla}` });
    await producto.abrir(elegido.url);
    await evidencia(`Ficha de producto - ${elegido.nombre}`);
  });

  test('3.1 Talla agotada: bloquea la compra y abre el modal de reserva con datos precargados', async ({ evidencia }) => {
    const talla = elegido.variacion.talla;
    await expect(producto.botonTalla(talla)).toHaveClass(/disabled/);

    await producto.seleccionarTalla(talla);

    await expect(producto.addToCart).toHaveClass(/disabled|wc-variation-is-unavailable/);
    await expect(producto.modalReserva).toBeVisible();
    await expect(producto.modalReserva).toContainText('no está en stock');
    await expect(producto.reservaTalla).toHaveValue(talla);
    await expect(producto.reservaReferencia).not.toHaveValue('');
    await expect(producto.reservaProducto).toHaveValue(elegido.nombre);
    await evidencia(`Modal de reserva - talla ${talla} agotada`);
  });

  test('3.2 Reserva: valida los campos obligatorios', async ({ evidencia }) => {
    await producto.seleccionarTalla(elegido.variacion.talla);
    await expect(producto.modalReserva).toBeVisible();
    await evidencia('Modal de reserva vacío');

    await producto.reservaEnviar.click();

    await expect(producto.reservaErrores).toHaveText([
      'El nombre es obligatorio.',
      'El correo electrónico es obligatorio.',
      'El teléfono es obligatorio.',
      'El documento de identidad es obligatorio.',
    ]);
    await evidencia('Mensajes de campos obligatorios');
  });

  test('3.3 Reserva: rechaza un correo inválido', async ({ evidencia }) => {
    await producto.seleccionarTalla(elegido.variacion.talla);
    await producto.reservaNombre.fill(reservante.nombre);
    await producto.reservaEmail.fill('correo-invalido');
    await producto.reservaTelefono.fill(reservante.telefono);
    await producto.reservaDocumento.fill(reservante.documento);
    await evidencia('Reserva con correo inválido');
    await producto.reservaEnviar.click();

    await expect(producto.reservaErrores).toHaveCount(1);
    await expect(producto.reservaErrores.first()).toContainText(/correo/i);
    await evidencia('Error de correo inválido');
  });

  test('3.4 Reserva: se puede cerrar el modal y la talla sigue sin poder comprarse', async ({ evidencia }) => {
    await producto.seleccionarTalla(elegido.variacion.talla);
    await expect(producto.modalReserva).toBeVisible();
    await evidencia('Modal de reserva abierto');
    await producto.reservaCerrar.click();
    await expect(producto.modalReserva).toBeHidden();
    await expect(producto.addToCart).toHaveClass(/disabled/);
    await evidencia('Modal cerrado - compra deshabilitada');
  });

  test('3.5 Reserva: envío exitoso del formulario', async ({ evidencia }) => {
    test.skip(!flags.enviarReserva, 'Envía una solicitud real a la tienda: activar con ALLOW_RESERVATION_SUBMIT=true');
    await producto.seleccionarTalla(elegido.variacion.talla);
    await producto.reservaNombre.fill(reservante.nombre);
    await producto.reservaEmail.fill(reservante.email);
    await producto.reservaTelefono.fill(reservante.telefono);
    await producto.reservaDocumento.fill(reservante.documento);
    await evidencia('Reserva diligenciada');
    await producto.reservaEnviar.click();

    // Nota: el formulario tiene reCAPTCHA invisible; en producción puede bloquear navegadores automatizados.
    await expect(producto.reservaRespuesta).toBeVisible({ timeout: 30_000 });
    await expect(producto.reservaRespuesta).toHaveClass(/forminator-success/);
    await evidencia('Reserva enviada con éxito');
  });
});
