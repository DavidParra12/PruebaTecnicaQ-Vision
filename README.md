# Pruebas E2E – bon-bonite.com (Playwright + TypeScript)

Automatización de 3 escenarios sobre la tienda WooCommerce https://www.bon-bonite.com usando el patrón **Page Object Model**.

## Estructura
```
pages/            Page Objects (BasePage, AccountPage, ProductPage, CartPage, CheckoutPage)
tests/
  01-registro-login.spec.ts     Escenario 1: validaciones de registro y login
  02-compra.spec.ts             Escenario 2: compra (producto → carrito → checkout → Wompi)
  03-reserva-agotado.spec.ts    Escenario 3: reserva de talla agotada (modal Forminator)
utils/
  test-data.ts      Datos de prueba e interruptores de seguridad
  product-finder.ts Busca dinámicamente un producto con talla disponible / agotada
```

## Instalación y ejecución
```powershell
npm install
npx playwright install chromium
copy .env.example .env
npm test                 # todos
npm run test:registro    # escenario 1
npm run test:compra      # escenario 2
npm run test:reserva     # escenario 3
npm run report           # reporte HTML
```

**Evidencias en el reporte:** cada caso adjunta capturas de página completa de sus pasos clave, numeradas
(`01 - Ficha de producto`, `02 - Talla seleccionada`, ...), más una captura final automática, pase o falle.
Se ven en `npm run report` → abrir el caso → sección *Attachments*. Para agregar más capturas en un test:
`await evidencia('Descripción del paso')` (fixture definido en `utils/fixtures.ts`).

**Navegador visible y maximizado:** por defecto Chromium se abre maximizado en cada ejecución, con una pausa de 300 ms entre acciones.
- Más lento para observar mejor: `SLOW_MO=800` en `.env`
- Velocidad normal: `SLOW_MO=0`
- Ocultarlo (CI/servidores sin pantalla): `HEADLESS=true`

## Casos de prueba
| ID | Escenario | Caso | ¿Crea datos reales? |
|----|-----------|------|---------------------|
| 1.1 | Registro | Campos obligatorios bloquean envío vacío | No |
| 1.2 | Registro | Correo con formato inválido | No |
| 1.3 | Registro | Exige autorizar tratamiento de datos | No |
| 1.4 | Registro | Aviso "Las contraseñas no coinciden." | No |
| 1.5 | Registro | Contraseña mínimo 8 caracteres | No |
| 1.6 | Login | Credenciales inválidas → error, sin sesión | No |
| 1.7 | Login | Campos vacíos bloquean envío | No |
| 1.8 | Registro+Login | Flujo feliz registro → logout → login (por cédula) | **Sí** – `ALLOW_ACCOUNT_CREATION` |
| 1.9 | Login | Login con usuario existente | No – requiere `TEST_USER`/`TEST_PASSWORD` |
| 2.1 | Compra | Talla disponible → carrito → checkout → Wompi (se detiene antes de pagar) | Solo el paso final – `ALLOW_PLACE_ORDER` |
| 2.2 | Compra | Checkout vacío muestra errores | Envía el checkout – `ALLOW_PLACE_ORDER` |
| 3.1 | Reserva | Talla agotada: compra bloqueada, modal con talla/referencia precargadas | No |
| 3.2 | Reserva | Mensajes de campos obligatorios | No |
| 3.3 | Reserva | Correo inválido | No |
| 3.4 | Reserva | Cerrar modal; la talla sigue sin poder comprarse | No |
| 3.5 | Reserva | Envío exitoso de la reserva | **Sí** – `ALLOW_RESERVATION_SUBMIT` |

## Consideraciones
- **Es producción.** Los casos que crean cuentas, pedidos o solicitudes están desactivados por defecto.
- **WAF:** el sitio respondió `403 Forbidden` al navegador automatizado tras varias páginas seguidas.
  Para ejecuciones completas pide al equipo del sitio que habilite la IP del runner o usa un ambiente de staging (`BASE_URL`).
- **reCAPTCHA invisible** en el formulario de reserva: el caso 3.5 puede fallar en producción; en staging conviene usar las claves de prueba de Google.
- El login usa el **número de cédula** (el campo solo admite dígitos), no el correo.
- Los productos no están fijos en el código: el inventario cambia y `product-finder.ts` los elige en cada ejecución.
