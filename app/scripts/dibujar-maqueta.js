// Exporta las capas de la escena de la entrada (assets/maqueta/fuente/escena.svg) a imágenes webp:
// una por g[data-capa] a 720×1380 (2x), el sol recortado a 4x. Se corre a mano cuando cambia el dibujo:
//   node scripts/dibujar-maqueta.js
// Necesita Playwright con Chromium y Python 3 con Pillow (no son dependencias de la app).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const FUENTE = path.join(__dirname, '..', 'assets', 'maqueta', 'fuente', 'escena.svg');
const SAL = path.join(__dirname, '..', 'assets', 'maqueta');
const CAPAS = ['fondo', 'estrellas', 'nube0', 'nube1', 'nube2', 'medio', 'frente', 'trama'];
// Recorte del sol en unidades del lienzo (y desde arriba del lienzo: viewBox y + 230). Igual que SOL en IntroMaqueta.tsx.
const SOL = { x: 230.75, y: 294.5, w: 62.5, h: 58.75 };

(async () => {
  const svg = fs.readFileSync(FUENTE, 'utf8');
  const navegador = await chromium.launch();
  const html = (ocultar) => `<html><body style="margin:0;background:transparent"><style>${ocultar}</style>${svg}</body></html>`;
  const tmp = fs.mkdtempSync('/tmp/maqueta-');
  for (const capa of CAPAS) {
    const pagina = await navegador.newPage({ viewport: { width: 360, height: 690 }, deviceScaleFactor: 2 });
    await pagina.setContent(html(`g[data-capa]{visibility:hidden} g[data-capa="${capa}"]{visibility:visible}`));
    const png = path.join(tmp, `${capa}.png`);
    await pagina.locator('svg').screenshot({ path: png, omitBackground: capa !== 'fondo' });
    await pagina.close();
    execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${png}'); im.save('${path.join(SAL, capa + '.webp')}', quality=${capa === 'fondo' ? 72 : 80}, method=6)`]);
    console.log(capa, fs.statSync(path.join(SAL, capa + '.webp')).size, 'bytes');
  }
  const pagina = await navegador.newPage({ viewport: { width: 360, height: 690 }, deviceScaleFactor: 4 });
  await pagina.setContent(html('g[data-capa]{visibility:hidden} g[data-capa="sol"]{visibility:visible}'));
  const png = path.join(tmp, 'sol.png');
  await pagina.screenshot({ path: png, omitBackground: true, clip: { x: SOL.x, y: SOL.y, width: SOL.w, height: SOL.h } });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').save('${path.join(SAL, 'sol.webp')}', quality=85, method=6)`]);
  console.log('sol', fs.statSync(path.join(SAL, 'sol.webp')).size, 'bytes');
  // Escena completa de día (sin estrellas), para usar de fondo quieto en otras pantallas.
  const todo = await navegador.newPage({ viewport: { width: 360, height: 690 }, deviceScaleFactor: 2 });
  await todo.setContent(html('g[data-capa="estrellas"]{visibility:hidden}'));
  const pngTodo = path.join(tmp, 'escena.png');
  await todo.locator('svg').screenshot({ path: pngTodo });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${pngTodo}').convert('RGB').save('${path.join(SAL, 'escena.webp')}', quality=74, method=6)`]);
  console.log('escena', fs.statSync(path.join(SAL, 'escena.webp')).size, 'bytes');
  await navegador.close();
})();
