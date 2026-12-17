// Dibuja el chucao (todas sus poses y trajes) como imágenes webp en assets/chucao/.
// La app los muestra con <Image> en vez de dibujarlo con react-native-svg: en Android (APK de prueba,
// 17 dic) el SVG salía como un huevo gris con patitas (solo se pintaban el ala y las patas).
// Solo se corre a mano cuando cambia el dibujo (formas.json):  node scripts/dibujar-chucao.js
// Necesita Playwright con Chromium y Python con Pillow (no son dependencias de la app).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const C = require('../src/componentes/chucao/formas.json').chucao;
const SAL = path.join(__dirname, '..', 'assets', 'chucao');
const PX = 360; // 100 unidades → 360 px (tamano máximo en la app ≈ 136 dp a 2.6x)
const TRAJES = ['natural', 'siete', 'carpintero', 'noche']; // "chucao" = natural
const PATA = { claro: '#3B3631', oscuro: '#C8B89C' };

function svg(traje, pose, ojoCerrado) {
  const col = C.trajes[traje];
  const p = C.poses[pose];
  const e = C.ojo;
  const cola = (q, rot, fill) => `<path d="${q.d}" transform="translate(${q.x} ${q.y}) rotate(${rot})" fill="${fill}"/>`;
  const colaHueco = (q, rot) => `<path d="${q.d}" transform="translate(${q.x} ${q.y}) rotate(${rot})" fill="none" stroke="#000" stroke-width="1.6"/>`;
  const cerrado = p.ojo === 'cerrado' || ojoCerrado;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX}" viewBox="0 0 100 100">
<defs>
  <clipPath id="cuerpo"><path d="${C.cuerpo}"/></clipPath>
  <mask id="hueco"><rect x="-50" y="-50" width="200" height="200" fill="#fff"/>${colaHueco(C.colaAtras, p.colaAtras)}${colaHueco(C.colaFrente, p.colaFrente)}</mask>
</defs>
<g transform="translate(5 5) scale(0.9)">
  <g mask="url(#hueco)">${cola(C.colaAtras, p.colaAtras, col.colaAtras)}${cola(C.colaFrente, p.colaFrente, col.cuerpo)}</g>
  <path d="${C.cuerpo}" fill="${col.cuerpo}"/>
  <g clip-path="url(#cuerpo)">
    <path d="${C.flancos}" fill="${col.flancos}"/>
    <ellipse cx="${C.mejilla.cx}" cy="${C.mejilla.cy}" rx="${C.mejilla.rx}" ry="${C.mejilla.ry}" fill="${col.mejilla}"/>
    <path d="${C.pecho}" fill="${col.pecho}"/>
    ${C.zigzag.map((d) => `<path d="${d}" stroke="${col.zigzag}" stroke-width="1.7" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
    <path d="M51 44 C61 43 67 53 65 63 C63 72 53 75 44 71 C39 67 41 52 51 44 Z" fill="rgba(35,22,12,0.30)"/>
    <path d="M45 63 C51 66 57 66 62 62 M44 56 C50 59 56 59 62 55" stroke="rgba(255,255,255,0.22)" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  </g>
  <path d="${C.ceja}" stroke="${col.ceja}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <path d="${C.pico}" fill="${col.pico}"/>
  ${cerrado
    ? `<path d="${C.ojoCerrado}" stroke="${col.pupila}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
    : `<circle cx="${e.cx}" cy="${e.cy}" r="${e.r}" fill="${col.ojo}"/><circle cx="${e.pupila.cx}" cy="${e.pupila.cy}" r="${e.pupila.r}" fill="${col.pupila}"/><circle cx="${e.brillo.cx}" cy="${e.brillo.cy}" r="${e.brillo.r}" fill="${col.ojo}"/>`}
</g></svg>`;
}

// Las patitas van aparte (encima del cuerpo no, debajo: la app las pone primero), en los dos colores.
const svgPatas = (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX}" viewBox="0 0 100 100"><g transform="translate(5 5) scale(0.9)" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M55 79 L53 93 M53 93 L47 94 M53 93 L59 94"/><path d="M65 79 L66 93 M66 93 L60 94 M66 93 L72 94"/></g></svg>`;

(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: PX, height: PX } });
  const lista = [];
  const todos = [];
  for (const traje of TRAJES) for (const pose of Object.keys(C.poses)) for (const ojo of ['abierto', 'cerrado']) {
    if (C.poses[pose].ojo === 'cerrado' && ojo === 'cerrado') continue;
    todos.push([`${traje}-${pose}-${ojo}`, svg(traje, pose, ojo === 'cerrado')]);
  }
  for (const pata of ['claro', 'oscuro']) todos.push([`patas-${pata}`, svgPatas(PATA[pata])]);
  for (const [nombre, dibujo] of todos) {
    await pagina.setContent(`<html><body style="margin:0;background:transparent">${dibujo}</body></html>`);
    const png = path.join('/tmp', `${nombre}.png`);
    await pagina.locator('svg').screenshot({ path: png, omitBackground: true });
    const webp = path.join(SAL, `${nombre}.webp`);
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').save('${webp}', quality=90, method=6)`]);
    lista.push(nombre);
  }
  await navegador.close();
  // Índice para que la app los encuentra con require() (Metro necesita rutas fijas).
  const idx = lista.map((n) => `  '${n}': require('../../../assets/chucao/${n}.webp'),`).join('\n');
  fs.writeFileSync(path.join(__dirname, '..', 'src', 'componentes', 'chucao', 'imagenes.ts'),
    `// Generado por scripts/dibujar-chucao.js. No editar a mano.\n// eslint-disable-next-line @typescript-eslint/no-require-imports\nexport const IMAGENES_CHUCAO: Record<string, number> = {\n${idx}\n};\n`);
  const total = lista.reduce((s, n) => s + fs.statSync(path.join(SAL, `${n}.webp`)).size, 0);
  console.log(lista.length, 'imágenes,', Math.round(total / 1024), 'KB');
})();
