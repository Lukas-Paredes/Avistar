// Gráficos de la ficha de Google Play: ícono 512, gráfico destacado 1024×500 y capturas 1080×1920 (es y en).
// Las capturas son la app de verdad (versión web, mismos datos), con avistamientos de prueba y fecha de enero de 2027.
// Uso, con la app exportada (cd app && npx expo export -p web --output-dir /tmp/webout):
//   node herramientas/play/graficos.js /tmp/webout
// Necesita Playwright con Chromium (no es dependencia de la app). Todo sale en docs/play/graficos/.
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = path.join(__dirname, '..', '..');
const SAL = path.join(RAIZ, 'docs', 'play', 'graficos');
const APP = process.argv[2];
const b64 = (f) => fs.readFileSync(path.join(RAIZ, f)).toString('base64');
const LETRA = `@font-face{font-family:Dosis;src:url(data:font/woff2;base64,${b64('web/fuentes/dosis.woff2')});font-weight:200 800}`;
const LIQUEN = '#C6E06A', NOCHE = '#1E2B57', PAPEL = '#FFFDF6';

const CAPTURAS = [
  ['1-salida', '/', { es: 'Elige adónde salir', en: 'Pick where to go' }],
  ['2-parque', '/lugar/parque-nacional-puyehue', { es: 'Mira qué aves verás este mes', en: 'See which birds to expect this month' }, async (p) => { await p.mouse.move(195, 400); await p.mouse.wheel(0, 330); }],
  ['3-ave', '/ave/scelorchilus-rubecula', { es: 'Conoce cada ave y su canto', en: 'Get to know each bird and its song' }],
  ['4-album', '/album', { es: 'Llena tu álbum de aves', en: 'Fill your bird album' }],
  ['5-que-ave-es', '/identificar?lugar=parque-nacional-conguillio', { es: '¿Qué ave es? Te damos pistas', en: 'Which bird is it? Follow the clues' }, async (p) => {
    // La vi → Sí, estoy en Conguillío → del tamaño de un zorzal
    for (const [papel, n] of [['button', 2], ['button', 3], ['button', 4]]) { await p.getByRole(papel).nth(n).click(); await p.waitForTimeout(900); }
  }],
  ['6-perfil', '/perfil', { es: 'Un juego distinto cada día', en: 'A different game every day' }],
];

const AVES = ['scelorchilus-rubecula', 'campephilus-magellanicus', 'megaceryle-torquata', 'aphrastura-spinicauda', 'elaenia-albiceps',
  'vanellus-chilensis', 'zonotrichia-capensis', 'milvago-chimango', 'cygnus-melancoryphus', 'turdus-falcklandii', 'ardea-alba',
  'sephanoides-sephaniodes', 'tachuris-rubrigastra', 'pteroptochos-tarnii'];
const PARQUES = ['parque-nacional-puyehue', 'parque-nacional-chiloe', 'parque-nacional-alerce-andino'];
const ANOTADAS = AVES.map((especie, i) => ({ id: `a${i}`, especie, lugar: PARQUES[i % 3], como: i % 5 === 1 ? 'oi' : 'vi', fecha: new Date(Date.UTC(2027, 0, 16 - i, 14)).toISOString() }));

const TIPOS = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const servir = () => new Promise((listo) => {
  const srv = http.createServer((q, r) => {
    let f = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(path.resolve(APP)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(APP, 'index.html');
    r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] ?? 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
  }).listen(0, '127.0.0.1', () => listo(srv));
});

async function foto(navegador, html, ancho, alto, salida, transparente) {
  const p = await navegador.newPage({ viewport: { width: ancho, height: alto } });
  await p.setContent(`<style>${LETRA}*{box-sizing:border-box;margin:0}body{width:${ancho}px;height:${alto}px;overflow:hidden;font-family:Dosis}</style>${html}`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: salida, omitBackground: !!transparente });
  await p.close();
}

async function pantalla(navegador, puerto, lengua, ruta, antes) {
  const c = await navegador.newContext({ viewport: { width: 390, height: 676 }, deviceScaleFactor: 2.4, locale: lengua === 'es' ? 'es-CL' : 'en-GB', timezoneId: 'America/Santiago' });
  await c.addInitScript(([vistas, idioma]) => {
    localStorage.setItem('avistar.bienvenida.v1', '1');
    localStorage.setItem('avistar.avistamientos.v1', vistas);
    localStorage.setItem('avistar.ajustes.v1', JSON.stringify({ idioma, oscuroAuto: false }));
    localStorage.setItem('avistar.juegos.v1', JSON.stringify({ puntos: 210, dias: {}, estampillas: ['colaptes-pitius', 'enicognathus-ferrugineus', 'cinclodes-patagonicus'], misiones: ['canto'] }));
  }, [JSON.stringify(ANOTADAS), lengua]);
  const p = await c.newPage();
  await p.clock.install({ time: new Date('2027-01-16T10:30:00-03:00') });
  await p.goto(`http://127.0.0.1:${puerto}${ruta}`);
  await p.waitForTimeout(7000);
  if (antes) { await antes(p); await p.waitForTimeout(900); }
  const png = await p.screenshot();
  await c.close();
  return png.toString('base64');
}

(async () => {
  fs.mkdirSync(SAL, { recursive: true });
  const navegador = await chromium.launch();
  const icono = fs.readFileSync(path.join(RAIZ, 'app/assets/fuente-svg/icon.svg'), 'utf8');
  const chucao = icono.replace(/<rect[^>]*\/>/, '').replace(/width="1024" height="1024"/, '');

  // Ícono: cuadrado completo, Google le redondea las esquinas.
  await foto(navegador, `<style>svg{width:512px;height:512px;display:block}</style>${icono}`, 512, 512, path.join(SAL, 'icono-512.png'));

  // Gráfico destacado: el chucao sobre verde liquen y el nombre. Sin precios ni "número 1" (Google no lo permite).
  const frase = { es: 'Sal a ver las aves de Chile', en: 'Go out and see the birds of Chile' };
  for (const l of ['es', 'en']) {
    await foto(navegador, `<body style="background:${LIQUEN};color:${NOCHE}">
      <div style="position:absolute;left:72px;top:0;height:500px;width:520px;display:flex;flex-direction:column;justify-content:center">
        <div style="font-weight:800;font-size:138px;line-height:1;letter-spacing:-2px">Avistar</div>
        <div style="font-weight:700;font-size:46px;line-height:1.1;margin-top:14px;text-wrap:balance">${frase[l]}</div></div>
      <div style="position:absolute;right:40px;top:34px;width:440px;height:440px">${chucao}</div></body>`, 1024, 500, path.join(SAL, `destacado-${l}.jpg`));
  }

  if (APP) {
    const srv = await servir();
    for (const l of ['es', 'en']) {
      fs.mkdirSync(path.join(SAL, l), { recursive: true });
      await Promise.all(CAPTURAS.map(async ([nombre, ruta, titulo, antes]) => {
        const img = await pantalla(navegador, srv.address().port, l, ruta, antes);
        await foto(navegador, `<body style="background:${LIQUEN};color:${NOCHE};text-align:center">
          <div style="height:264px;padding:0 60px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:76px;line-height:1.05;text-wrap:balance">${titulo[l]}</div>
          <div style="position:absolute;left:60px;top:264px;width:960px;height:1720px;padding:12px;border-radius:64px;background:${NOCHE}">
            <img src="data:image/png;base64,${img}" style="width:936px;border-radius:52px;display:block;background:${PAPEL}"></div></body>`,
        1080, 1920, path.join(SAL, l, `${nombre}.jpg`));
      }));
    }
    srv.close();
  }
  await navegador.close();
})();
