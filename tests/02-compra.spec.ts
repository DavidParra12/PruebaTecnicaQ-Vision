import { test, expect } from '../utils/fixtures';
import { ProductPage } from '../pages/ProductPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { buscarProducto, tallaDisponible } from '../utils/product-finder';
import { comprador, flags } from '../utils/test-data';

/**
 * ESCENARIO 2 — Compra de un producto
 * Busca un producto con talla en stock → lo agrega al carrito → valida carrito →
 * diligencia el checkout → selecciona Wompi. Por defecto se detiene ANTES de "Realizar pedido".
 * Cada paso adjunta una captura al reporte (fixture `evidencia`).
 */
test.describe('Escenario 2: Compra', () => {
  test('2.1 Compra de producto con talla disponible hasta la pasarela de pago', async ({ page, evidencia }) => {
    const producto = new ProductPage(page);
    const carrito = new CartPage(page);
    const checkout = new CheckoutPage(page);

    const elegido = await test.step('Buscar producto con talla disponible', async () => {
      await producto.goto('/');
      await evidencia('Página de inicio');
      return buscarProducto(page, tallaDisponible);
    });
    test.info().annotations.push({ type: 'producto', description: `${elegido.nombre} — talla ${elegido.variacion.talla}` });

    await test.step('Seleccionar talla y agregar al carrito', async () => {
      await producto.abrir(elegido.url);
      await evidencia(`Ficha de producto - ${elegido.nombre}`);
      await producto.seleccionarTalla(elegido.variacion.talla);
      await expect(producto.botonTalla(elegido.variacion.talla)).not.toHaveClass(/disabled/);
      await evidencia(`Talla ${elegido.variacion.talla} seleccionada`);
      await producto.agregarAlCarrito();
      await expect(producto.mensajeExito).toContainText(/añadido a tu carrito/i);
      await expect(producto.cartCount).toHaveText('1');
      await evidencia('Producto añadido al carrito');
    });

    await test.step('Validar el carrito', async () => {
      await carrito.abrir();
      await expect(carrito.items).toHaveCount(1);
      await expect(carrito.item(elegido.nombre)).toContainText(elegido.variacion.talla);
      await evidencia('Carrito con el producto');
      await carrito.irAFinalizarCompra();
    });

    await test.step('Diligenciar datos de facturación', async () => {
      await expect(checkout.form).toBeVisible();
      await expect(checkout.resumen).toContainText(elegido.nombre);
      await evidencia('Checkout vacío');
      await checkout.completarFacturacion(comprador);
      await checkout.seleccionarWompiYAceptarTerminos();
      await expect(checkout.realizarPedido).toBeEnabled();
      await evidencia('Checkout diligenciado con Wompi y términos aceptados');
    });

    await test.step('Realizar pedido (solo con ALLOW_PLACE_ORDER=true)', async () => {
      test.skip(!flags.realizarPedido, 'Crea un pedido real: activar con ALLOW_PLACE_ORDER=true');
      await checkout.realizarPedido.click();
      // Wompi redirige a su checkout externo o a la página de pedido recibido
      await expect(page).toHaveURL(/checkout\.wompi\.co|pedido-recibido|order-received/, { timeout: 60_000 });
      await evidencia('Redirección a la pasarela de pago');
    });
  });

  test('2.2 Checkout: no permite realizar el pedido con campos obligatorios vacíos', async ({ page, evidencia }) => {
    test.skip(!flags.realizarPedido, 'Envía el formulario de checkout: activar con ALLOW_PLACE_ORDER=true');
    const producto = new ProductPage(page);
    const carrito = new CartPage(page);
    const checkout = new CheckoutPage(page);

    const elegido = await buscarProducto(page, tallaDisponible);
    await producto.abrir(elegido.url);
    await producto.seleccionarTalla(elegido.variacion.talla);
    await producto.agregarAlCarrito();
    await carrito.abrir();
    await carrito.irAFinalizarCompra();
    await evidencia('Checkout sin diligenciar');

    await checkout.realizarPedido.click();
    await expect(checkout.errores).toBeVisible({ timeout: 30_000 });
    await expect(page).toHaveURL(/finalizar-compra/);
    await evidencia('Errores de campos obligatorios');
  });
});
