import { Page } from '@playwright/test';
import { ProductPage, Variacion } from '../pages/ProductPage';

/**
 * El inventario del sitio cambia a diario, así que los productos no se "quemán" en el código:
 * se recorre una categoría y se elige dinámicamente un producto que cumpla la condición.
 */
const CATEGORIAS = [
  '/categoria-producto/zapatos-mujer/',
  '/categoria-producto/zapatos-mujer/planos/',
  '/categoria-producto/zapatos-mujer/tacones/',
  '/categoria-producto/zapatos-mujer/botas-y-botines/',
];

async function urlsDeProductos(page: Page, categoria: string): Promise<string[]> {
  const resp = await page.goto(categoria, { waitUntil: 'domcontentloaded' });
  if (resp && resp.status() === 403) throw new Error(`El WAF del sitio respondió 403 en ${categoria}`);
  const urls = await page.locator('a[href*="/producto/"]').evaluateAll((as) =>
    [...new Set(as.map((a) => (a as HTMLAnchorElement).href))].filter((h) => !h.includes('bono-de-regalo')),
  );
  return urls;
}

export async function buscarProducto(
  page: Page,
  condicion: (vars: Variacion[]) => Variacion | undefined,
  maxProductos = 25,
): Promise<{ url: string; nombre: string; variacion: Variacion }> {
  const producto = new ProductPage(page);
  const vistos = new Set<string>();
  for (const cat of CATEGORIAS) {
    for (const url of await urlsDeProductos(page, cat)) {
      if (vistos.has(url) || vistos.size >= maxProductos) continue;
      vistos.add(url);
      await page.waitForTimeout(800); // pausa entre páginas para no disparar el WAF del sitio
      const resp = await page.goto(url, { waitUntil: 'domcontentloaded' });
      if (resp && resp.status() === 403) throw new Error(`El WAF del sitio respondió 403 en ${url}`);
      const variacion = condicion(await producto.variaciones());
      if (variacion) {
        return { url, nombre: (await producto.titulo.innerText()).trim(), variacion };
      }
    }
  }
  throw new Error(`No se encontró un producto que cumpla la condición tras revisar ${vistos.size} productos`);
}

export const tallaDisponible = (vars: Variacion[]) => vars.find((v) => v.enStock);
export const tallaAgotada = (vars: Variacion[]) =>
  vars.some((v) => v.enStock) ? vars.find((v) => !v.enStock) : undefined; // producto activo con una talla agotada
