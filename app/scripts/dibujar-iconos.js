// Pasa a PNG los SVG del chucao (assets/fuente-svg/, los escribe herramientas/formas_chucao.py).
// Solo se corre a mano cuando cambia el dibujo:  node scripts/dibujar-iconos.js
// Necesita Playwright con Chromium (no es dependencia de la app).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SVG = path.join(__dirname, '..', 'assets', 'fuente-svg');
const SAL = path.join(__dirname, '..', 'assets');
const TAMANOS = {
  icon: 1024, 'android-icon-foreground': 1024, 'android-icon-background': 1024, 'android-icon-monochrome': 1024,
  'splash-icon': 1024, favicon: 196, logo: 512, logo_blanco: 256, notificacion: 96,
};

(async () => {
  const navegador = await chromium.launch();
  for (const [nombre, t] of Object.entries(TAMANOS)) {
    const pagina = await navegador.newPage({ viewport: { width: t, height: t } });
    const svg = fs.readFileSync(path.join(SVG, `${nombre}.svg`), 'utf8').replace(/width="1024" height="1024"/, `width="${t}" height="${t}"`);
    await pagina.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await pagina.locator('svg').screenshot({ path: path.join(SAL, `${nombre}.png`), omitBackground: true });
    await pagina.close();
    console.log(nombre, t);
  }
  await navegador.close();
})();
