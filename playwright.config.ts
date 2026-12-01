import { defineConfig } from '@playwright/test';
import 'dotenv/config';

const headless = process.env.HEADLESS === 'true';

export default defineConfig({
  testDir: './tests',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1, // sitio en producción: ejecución secuencial para no generar carga
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    browserName: 'chromium',
    // Navegador visible en cada ejecución. Para correr oculto (p. ej. en CI): HEADLESS=true
    headless,
    // viewport null = la página usa el tamaño real de la ventana (maximizada).
    // En modo oculto no hay ventana que maximizar, así que se usa 1920x1080.
    viewport: headless ? { width: 1920, height: 1080 } : null,
    launchOptions: {
      args: ['--start-maximized'],
      // Pausa en ms entre acciones para poder seguir lo que hace la prueba (SLOW_MO=0 para desactivar)
      slowMo: Number(process.env.SLOW_MO ?? 300),
    },
    baseURL: process.env.BASE_URL || 'https://www.bon-bonite.com',
    locale: 'es-CO',
    timezoneId: 'America/Bogota',
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    // Captura de página completa al final de TODAS las pruebas (pasen o fallen).
    // Las capturas de cada paso se agregan con el fixture `evidencia` (utils/fixtures.ts).
    screenshot: { mode: 'on', fullPage: true },
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  // Nota: el sitio tiene un WAF que puede responder 403 al tráfico automatizado.
  // Para ejecuciones completas, pedir al equipo del sitio que habilite (allowlist) la IP del runner
  // o apuntar BASE_URL a un ambiente de staging.
  projects: [{ name: 'chromium' }],
});
