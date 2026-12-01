import { test as base, expect } from '@playwright/test';

type Evidencia = (nombre: string) => Promise<void>;

/**
 * Extiende el `test` de Playwright con el fixture `evidencia`:
 * toma una captura de página completa y la adjunta al reporte HTML con un nombre numerado
 * (01 - ..., 02 - ...) para que el reporte muestre la secuencia de pasos de cada caso.
 */
export const test = base.extend<{ evidencia: Evidencia }>({
  evidencia: async ({ page }, use, testInfo) => {
    let paso = 0;
    await use(async (nombre: string) => {
      paso += 1;
      const etiqueta = `${String(paso).padStart(2, '0')} - ${nombre}`;
      await test.step(`📸 ${etiqueta}`, async () => {
        const body = await page.screenshot({ fullPage: true });
        await testInfo.attach(etiqueta, { body, contentType: 'image/png' });
      });
    });
  },
});

export { expect };
