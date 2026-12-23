// La Pajarera: galería de fotógrafos aprobados, subida de fotos y panel para revisarlas.
// Habla con Supabase sin librerías. Quién puede hacer qué lo decide la base (servidor/base.sql), no esta página.
const Pajarera = (() => {
  // ---------- Fotos: máxima calidad y sin metadatos ----------
  const LADO_MAX = 4096, LADO_MIN = 1600, PESO_MAX = 8e6, LADO_CHICA = 900;

  /**
   * Copia un JPEG sin volver a comprimirlo y sin nada que no sea la imagen: fuera EXIF, GPS, XMP, IPTC,
   * miniaturas, comentarios y lo que venga pegado después del final. Deja el perfil de color y el giro.
   */
  function limpiarJpeg(buf) {
    const b = new Uint8Array(buf), partes = [], lee = (i) => (b[i] << 8) | b[i + 1];
    const dice = (i, t) => [...t].every((c, k) => b[i + k] === c.charCodeAt(0));
    if (lee(0) !== 0xffd8) throw new Error('No es un JPEG');
    let i = 2, giro = 1, fin = false;
    while (i < b.length - 1) {
      if (b[i] !== 0xff) throw new Error('JPEG dañado');
      if (b[i + 1] === 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xd9) { fin = true; break; }
      let hasta = i + 2 + lee(i + 2);
      if (m === 0xe1 && dice(i + 4, 'Exif\0')) giro = leerGiro(b, i + 10, hasta) || giro;
      const deja = (m < 0xe0 && m !== 0xfe) || m === 0xee || (m === 0xe0 && lee(i + 2) === 16)
        || (m === 0xe2 && dice(i + 4, 'ICC_PROFILE')) || (m > 0xef && m !== 0xfe);
      if (m === 0xda) while (hasta < b.length - 1 && !(b[hasta] === 0xff && b[hasta + 1] !== 0 && (b[hasta + 1] < 0xd0 || b[hasta + 1] > 0xd7))) hasta++;
      if (deja) partes.push(b.subarray(i, hasta));
      i = hasta;
    }
    if (!fin) throw new Error('JPEG incompleto');
    // Si la cámara guardó la foto girada, se deja un EXIF mínimo que solo dice el giro.
    const exif = giro > 1 ? [new Uint8Array([0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, giro, 0, 0, 0, 0, 0, 0])] : [];
    return new Blob([new Uint8Array([0xff, 0xd8]), ...exif, ...partes, new Uint8Array([0xff, 0xd9])], { type: 'image/jpeg' });
  }

  function leerGiro(b, base, hasta) {
    const chico = b[base] === 0x49, n = (i, k) => { let v = 0; for (let j = 0; j < k; j++) v += b[i + j] * 2 ** (8 * (chico ? j : k - 1 - j)); return v; };
    const ifd = base + n(base + 4, 4), total = n(ifd, 2);
    for (let k = 0; k < total; k++) {
      const e = ifd + 2 + k * 12;
      if (e + 12 > hasta) return 0;
      if (n(e, 2) === 0x0112) { const g = n(e + 8, 2); return g >= 1 && g <= 8 ? g : 0; }
    }
    return 0;
  }

  function dibujar(im, lado, calidad) {
    const k = Math.min(1, lado / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
    return new Promise((si, no) => c.toBlob((r) => (r ? si({ archivo: r, ancho: c.width, alto: c.height }) : no(new Error('Sin memoria'))), 'image/jpeg', calidad));
  }

  /** De la foto elegida saca la grande (intacta si se puede) y una liviana para las galerías. */
  async function preparar(archivo) {
    const im = await createImageBitmap(archivo, { imageOrientation: 'from-image' }).catch(() => { throw new Aviso('No pudimos abrir ese archivo. Prueba con un JPG.'); });
    const mayor = Math.max(im.width, im.height);
    if (mayor < LADO_MIN) throw new Aviso(`Esa foto mide ${im.width} × ${im.height}. Necesitamos al menos ${LADO_MIN} píxeles en su lado más largo.`);
    const chica = (await dibujar(im, LADO_CHICA, 0.82)).archivo;
    if (archivo.type === 'image/jpeg' && mayor <= LADO_MAX && archivo.size <= PESO_MAX) {
      try { return { grande: limpiarJpeg(await archivo.arrayBuffer()), chica, ancho: im.width, alto: im.height }; } catch { /* JPEG raro: se dibuja de nuevo */ }
    }
    const g = await dibujar(im, LADO_MAX, 0.92);
    return { grande: g.archivo, chica, ancho: g.ancho, alto: g.alto };
  }

  /** Error con un texto que sí se le muestra a la persona. */
  class Aviso extends Error {}

  // ---------- Supabase ----------
  function servidor({ url, clave }) {
    const GUARDADA = 'avistar.pajarera.sesion';
    let sesion = JSON.parse(localStorage.getItem(GUARDADA) || 'null'), renovando = null;
    const guardar = (s) => { sesion = s; if (s) localStorage.setItem(GUARDADA, JSON.stringify({ access_token: s.access_token, refresh_token: s.refresh_token, user: { id: s.user.id } })); else localStorage.removeItem(GUARDADA); };

    async function pedir(ruta, { metodo = 'GET', cuerpo, tipo, blob, cabeceras, repetida } = {}) {
      const cab = { apikey: clave, ...cabeceras };
      if (sesion) cab.Authorization = `Bearer ${sesion.access_token}`;
      if (cuerpo) cab['Content-Type'] = tipo || 'application/json';
      let r;
      try { r = await fetch(url + ruta, { method: metodo, headers: cab, body: cuerpo && !tipo ? JSON.stringify(cuerpo) : cuerpo }); } catch { throw new Aviso('No hay conexión. Prueba de nuevo.'); }
      if (r.ok) return blob ? r.blob() : r.json().catch(() => null);
      const e = await r.json().catch(() => ({}));
      const vencida = r.status === 401 || e.code === 'PGRST303' || /jwt expired|exp.*claim/i.test(e.message || '');
      if (vencida && sesion && !repetida && !ruta.startsWith('/auth/')) {
        renovando ||= pedir('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: sesion.refresh_token } }).then(guardar).finally(() => { renovando = null; });
        try { await renovando; } catch { guardar(null); throw new Aviso('Tu sesión venció. Entra de nuevo.'); }
        return pedir(ruta, { metodo, cuerpo, tipo, blob, cabeceras, repetida: true });
      }
      throw Object.assign(new Error(e.message || e.msg || r.status), { codigo: e.error_code || e.code, estado: r.status });
    }
    const subirA = (balde, ruta, archivo) => pedir(`/storage/v1/object/${balde}/${ruta}`, { metodo: 'POST', cuerpo: archivo, tipo: 'image/jpeg', cabeceras: { 'x-upsert': 'true', 'cache-control': 'max-age=604800' } });
    const borrarDe = (balde, rutas) => pedir(`/storage/v1/object/${balde}`, { metodo: 'DELETE', cuerpo: { prefixes: rutas } });
    const bajarDe = (balde, ruta) => pedir(`/storage/v1/object/${balde}/${ruta}`, { blob: true });
    const enRevision = (f) => ['grande', 'chica'].map((n) => `${f.fotografo}/${f.id}/${n}.jpg`);
    const publicas = (f) => ['grande', 'chica'].map((n) => `${f.id}/${n}.jpg`);
    const CAMPOS = 'select=*,ave_:aves(nombre,delicada),lugar_:lugares(nombre)';

    return {
      foto: (f, cual) => `${url}/storage/v1/object/public/pajarera/${f.id}/${cual}.jpg`,
      donde: () => fetch('donde.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
      perfiles: () => pedir('/rest/v1/perfiles?fotos=gt.0&order=fotos.desc,nombre'),
      perfil: async (de) => (await pedir(`/rest/v1/perfiles?instagram=eq.${encodeURIComponent(de)}`))[0],
      galeria: (de) => pedir(`/rest/v1/galeria?order=publicada.desc,id&limit=60${de ? `&instagram=eq.${encodeURIComponent(de)}` : ''}`),
      listas: async () => { const [aves, lugares] = await Promise.all([pedir('/rest/v1/aves?order=nombre'), pedir('/rest/v1/lugares?order=nombre')]); return { aves, lugares }; },
      aletear: (id, de, si) => pedir('/rest/v1/rpc/aletear', { metodo: 'POST', cuerpo: { cual: id, de, si } }),

      conSesion: () => !!sesion,
      async entrar(email, password) { guardar(await pedir('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email, password } })); },
      async registrar(email, password) {
        const s = await pedir('/auth/v1/signup', { metodo: 'POST', cuerpo: { email, password } });
        if (!s.access_token) throw new Aviso('Te mandamos un correo para confirmar tu cuenta. Ábrelo y después entra aquí.');
        guardar(s);
      },
      async salir() { await pedir('/auth/v1/logout?scope=local', { metodo: 'POST' }).catch(() => {}); guardar(null); },
      async yo() {
        const [f, admin] = await Promise.all([pedir(`/rest/v1/fotografos?id=eq.${sesion.user.id}`), pedir('/rest/v1/rpc/es_admin', { metodo: 'POST', cuerpo: {} })]);
        return { fotografo: f[0], admin };
      },
      postular: (d) => pedir('/rest/v1/fotografos', { metodo: 'POST', cuerpo: d }),
      misFotos: () => pedir(`/rest/v1/fotos?${CAMPOS}&fotografo=eq.${sesion.user.id}&order=subida_en.desc`),
      async subir({ grande, chica, ...f }) {
        const foto = { id: crypto.randomUUID(), fotografo: sesion.user.id }, rutas = enRevision(foto);
        try {
          await Promise.all([subirA('revision', rutas[0], grande), subirA('revision', rutas[1], chica)]);
          await pedir('/rest/v1/fotos', { metodo: 'POST', cuerpo: { id: foto.id, ...f } });
        } catch (e) { borrarDe('revision', rutas).catch(() => {}); throw e; }
      },
      async retirar(f) {
        await Promise.all([borrarDe('revision', enRevision(f)), borrarDe('pajarera', publicas(f))]);
        await pedir(`/rest/v1/fotos?id=eq.${f.id}`, { metodo: 'DELETE' });
      },
      porRevisar: (f) => bajarDe('revision', enRevision(f)[0]),
      // Muestra al dueño o al admin una foto, esté o no publicada.
      async privada(f, cual) { return f.estado === 'aprobada' ? this.foto(f, cual) : URL.createObjectURL(await bajarDe('revision', `${f.fotografo}/${f.id}/${cual}.jpg`)); },

      async pendientes() {
        const [personas, fotos] = await Promise.all([pedir('/rest/v1/fotografos?estado=eq.pendiente&order=acepto_en'),
          pedir(`/rest/v1/fotos?${CAMPOS},fotografo_:fotografos(nombre,instagram)&estado=eq.pendiente&order=subida_en`)]);
        return { personas, fotos };
      },
      decidirPersona: (id, si) => pedir('/rest/v1/rpc/decidir_fotografo', { metodo: 'POST', cuerpo: { cual: id, aprobar: si } }),
      /** `vista` es el archivo que el admin tuvo en pantalla. */
      async decidirFoto(f, si, porque = '', vista = null) {
        const rutas = enRevision(f), publica = publicas(f);
        if (si) {
          // Se limpia otra vez aquí: así ninguna ubicación llega a lo público, aunque alguien suba sin pasar por esta página.
          // Se publica lo mismo que se vio, y la chica sale de ahí: si alguien cambia el archivo mientras tanto, o manda
          // una chica distinta de la grande, no llega a lo público.
          const grande = limpiarJpeg(await vista.arrayBuffer());
          const chica = (await dibujar(await createImageBitmap(vista, { imageOrientation: 'from-image' }), LADO_CHICA, 0.82)).archivo;
          await Promise.all([subirA('pajarera', publica[0], grande), subirA('pajarera', publica[1], chica)]);
        }
        await pedir('/rest/v1/rpc/decidir_foto', { metodo: 'POST', cuerpo: { cual: f.id, aprobar: si, por_que: porque } });
        await borrarDe('revision', rutas).catch(() => {});
      },
    };
  }

  // ---------- Pantallas ----------
  function pantallas(api, conf) {
    const $ = (s, r = document) => r.querySelector(s);
    /** Crea un elemento. El texto siempre entra como texto, nunca como HTML. */
    const el = (tag, props = {}, ...hijos) => {
      const e = document.createElement(tag);
      for (const [k, v] of Object.entries(props)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
      e.append(...hijos.filter((h) => h != null && h !== '')); return e;
    };
    const boton = (texto, alTocar, clase = 'boton') => el('button', { type: 'button', className: clase, onclick: alTocar }, texto);
    const instagram = (cuenta) => el('a', { href: `https://www.instagram.com/${encodeURIComponent(cuenta)}/` }, `@${cuenta}`);
    const perfilDe = (cuenta) => (conf.demo ? `#de-${cuenta}` : `galeria.html?de=${encodeURIComponent(cuenta)}`);
    const donde = (f) => (f.lugar ? `${f.lugar}, ${f.region}` : f.region);
    const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const cuando = (f) => { const [a, m, d] = f.tomada.split('-').map(Number); return `${f.delicada ? '' : `${d} de `}${MESES[m - 1]} de ${a}`; };
    const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
    const explicar = (e) => {
      if (e instanceof Aviso) return e.message;
      if (e.codigo === 'invalid_credentials') return 'El correo o la clave no coinciden.';
      if (e.codigo === 'user_already_exists') return 'Ya hay una cuenta con ese correo. Entra con ella.';
      if (e.codigo === 'weak_password') return 'Esa clave es muy fácil. Usa una más larga.';
      if (e.codigo === 'email_not_confirmed') return 'Falta confirmar tu correo. Busca el mensaje que te mandamos.';
      if (e.codigo === 'P0001') return `${e.message}.`;
      console.error(e); return 'Algo falló. Prueba de nuevo en un rato.';
    };
    /** Corre algo con el botón apagado y muestra el error al lado. */
    const conAviso = async (b, estado, texto, f) => {
      const antes = b.textContent; b.disabled = true; b.textContent = texto; estado.textContent = '';
      try { await f(); } catch (e) { estado.textContent = explicar(e); } finally { b.disabled = false; b.textContent = antes; }
    };

    // ♥: un número al azar en este navegador evita contar dos veces. No es una cuenta.
    const guardado = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
    const mios = new Set(guardado('avistar.pajarera.aleteos', []));
    const quien = () => { let q = guardado('avistar.pajarera.quien', ''); if (!q) { q = crypto.randomUUID(); localStorage.setItem('avistar.pajarera.quien', JSON.stringify(q)); } return q; };
    const corazones = (f) => {
      const b = el('button', { type: 'button', className: 'aleteo' });
      const pintar = () => { const si = mios.has(f.id); b.textContent = `${si ? '♥' : '♡'} ${f.aleteos}`; b.setAttribute('aria-pressed', si); b.setAttribute('aria-label', `Me gusta. ${f.aleteos} en total`); };
      b.addEventListener('click', async () => {
        const si = !mios.has(f.id), poner = (v) => { if (v) mios.add(f.id); else mios.delete(f.id); };
        b.disabled = true; poner(si); f.aleteos += si ? 1 : -1; pintar();
        try { f.aleteos = await api.aletear(f.id, quien(), si); localStorage.setItem('avistar.pajarera.aleteos', JSON.stringify([...mios])); } catch { poner(!si); f.aleteos += si ? -1 : 1; }
        b.disabled = false; pintar();
      });
      pintar(); return b;
    };

    const visor = el('dialog', { className: 'visor' });
    visor.addEventListener('click', (e) => { if (e.target === visor) visor.close(); });
    visor.addEventListener('close', () => visor.replaceChildren());
    document.body.append(visor);
    const abrir = (src, previa, alt, pie) => {
      const im = el('img', { src: previa, alt }), grande = new Image();
      grande.onload = () => { im.src = src; }; grande.src = src;
      visor.replaceChildren(im, el('div', { className: 'pie' }, typeof pie === 'string' ? el('p', {}, pie) : pie, boton('Cerrar', () => visor.close(), 'boton claro')));
      visor.showModal();
    };

    /** La fichita que se ve al abrir una foto: qué ave es, dónde y cuándo se tomó, y dónde verla este mes. */
    let sitios = null;
    const fichita = (f, autor) => {
      const dato = (t, ...v) => el('div', {}, el('dt', {}, t), el('dd', {}, ...v));
      const cientifico = el('i'), ver = el('div', { className: 'verla' }), mes = new Date().getMonth();
      (sitios ||= api.donde().catch((e) => { sitios = null; throw e; })).then(({ lugares, aves }) => {
        const a = aves[f.ave]; if (!a) return;
        cientifico.textContent = a.cientifico;
        if (f.delicada) ver.append(el('p', {}, 'Es un ave delicada, así que no decimos en qué parques está.'));
        else if (a.meses[mes]) ver.append(el('h3', {}, `Dónde verla en ${MESES[mes]}`), el('p', {}, a.meses[mes][0] ? 'Muy probable en:' : 'A veces se ve en:'), el('ul', {}, ...a.meses[mes][1].map((k) => el('li', {}, lugares[k]))));
        else ver.append(el('p', {}, `No tenemos registros de esta ave en ${MESES[mes]} en los parques del mapa.`));
      }).catch((e) => console.error(e));
      return el('div', { className: 'fichita' }, el('h2', {}, f.ave_nombre), cientifico,
        el('dl', {}, dato('Lugar', donde(f)), dato('Fecha', cuando(f)), dato('Foto', autor), f.nota ? dato('Nota', f.nota) : ''), ver);
    };

    const tarjeta = (f, conAutor = true) => {
      const im = el('img', { src: api.foto(f, 'chica'), alt: f.ave_nombre, width: f.ancho, height: f.alto, loading: 'lazy' });
      const autor = f.credito || `${f.autor}, @${f.instagram}`;
      return el('figure', { className: 'foto' },
        el('button', { type: 'button', className: 'abre', 'aria-label': `Ver ${f.ave_nombre} en grande`, onclick: () => abrir(api.foto(f, 'grande'), im.src, f.ave_nombre, fichita(f, autor)) }, im),
        el('figcaption', {}, corazones(f), el('b', {}, f.ave_nombre), conAutor ? el('a', { href: perfilDe(f.instagram) }, `${f.autor}, @${f.instagram}`) : '', conAutor ? el('br') : '', donde(f),
          f.credito ? el('small', {}, el('br'), f.credito) : ''));
    };

    // Muro de la página Fotógrafos
    async function muro() {
      const caja = $('#muro-vivo'); if (!caja) return;
      try {
        const [personas, fotos] = await Promise.all([api.perfiles(), api.galeria()]);
        if (!fotos.length) return;
        const muroEl = $('#muro-vivo'); muroEl.replaceChildren(...fotos.map((f) => tarjeta(f)));
        $('#quienes').replaceChildren(...personas.map((p) => el('a', { className: 'boton claro', href: perfilDe(p.instagram) }, `${p.nombre} (${p.fotos})`)));
        $('#con-gente').hidden = false;
      } catch (e) { console.error(e); /* quedan las fotos libres */ }
    }

    // Perfil de un fotógrafo
    async function galeria(de) {
      const caja = $('#perfil'); if (!caja) return;
      caja.replaceChildren(el('p', {}, 'Cargando…'));
      try {
        const [p, fotos] = await Promise.all([de ? api.perfil(de) : null, de ? api.galeria(de) : []]);
        if (!p) { caja.replaceChildren(el('h1', {}, 'No encontramos este perfil'), el('p', { className: 'bajada' }, el('a', { href: 'fotografos.html' }, 'Ver el muro'))); return; }
        if (!conf.demo) document.title = `${p.nombre} en La Pajarera de Avistar`;
        const total = fotos.reduce((s, f) => s + f.aleteos, 0);
        $('#perfil-sello').hidden = false;
        caja.replaceChildren(el('h1', {}, p.nombre), el('p', { className: 'bajada' }, instagram(p.instagram), `, ${p.comuna}`),
          p.sobre ? el('p', { className: 'bajada' }, p.sobre) : '',
          el('p', { className: 'bajada' }, `${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'} · ${total} ♥`));
        $('#perfil-fotos').replaceChildren(...fotos.map((f) => tarjeta(f, false)));
      } catch (e) { caja.replaceChildren(el('p', {}, explicar(e))); }
    }

    // Mis fotos: postular, entrar y subir
    async function misFotos() {
      const caja = $('#mis-fotos'); if (!caja) return;
      const secciones = ['entrar', 'espera', 'subir'], mostrar = (s) => secciones.forEach((x) => { $(`#p-${x}`).hidden = x !== s; });
      const estado = $('#p-aviso');
      const actualizar = async () => {
        estado.textContent = '';
        $('#p-salir').hidden = !api.conSesion();
        if (!api.conSesion()) return mostrar('entrar');
        let yo; try { yo = await api.yo(); } catch (e) { estado.textContent = explicar(e); return mostrar(api.conSesion() ? '' : 'entrar'); }
        $('#p-panel').hidden = !yo.admin;
        const f = yo.fotografo;
        if (!f) { mostrar('entrar'); $('#f-entrar').hidden = true; return ponerCuenta(false); }
        if (f.estado !== 'aprobado') {
          mostrar('espera');
          $('#p-espera').replaceChildren(...(f.estado === 'pendiente'
            ? [el('h2', {}, 'Falta un paso'), el('p', { className: 'bajada' }, 'Mándanos este código por Instagram desde ', el('b', {}, `@${f.instagram}`), '. Así sabemos que la cuenta es tuya.'), el('p', { className: 'codigo' }, f.codigo),
              el('div', { className: 'botones' }, el('a', { className: 'boton', href: 'https://ig.me/m/avistar.app' }, 'Abrir Instagram')), el('p', { className: 'nota' }, 'Cuando te aprobemos, aquí mismo vas a poder subir tus fotos.')]
            : [el('h2', {}, 'Por ahora no'), el('p', { className: 'bajada' }, 'No aprobamos esta postulación. Si crees que es un error, escríbenos a @avistar.app.')]));
          return undefined;
        }
        mostrar('subir');
        $('#p-perfil').href = perfilDe(f.instagram);
        await Promise.all([llenarListas(), pintarMias()]);
        return undefined;
      };

      // Postular sirve también a quien ya tiene cuenta pero no alcanzó a mandar sus datos.
      let pideCuenta = true;
      const ponerCuenta = (si) => { pideCuenta = si; const c = $('#f-cuenta-nueva'); c.hidden = !si; c.querySelectorAll('input').forEach((i) => { i.disabled = !si; }); };
      const postula = $('#f-postula'), entra = $('#f-entrar'), sube = $('#f-subir');
      postula.addEventListener('submit', (e) => {
        e.preventDefault(); const v = postula.elements;
        const cuenta = v.instagram.value.trim().replace(/^.*instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '').toLowerCase();
        conAviso($('button', postula), $('[role=status]', postula), 'Enviando…', async () => {
          if (!/^[a-z0-9._]{1,30}$/.test(cuenta)) throw new Aviso('Revisa tu cuenta de Instagram.');
          if (pideCuenta) { await api.registrar(v.correo.value.trim(), v.clave.value); ponerCuenta(false); }
          await api.postular({ nombre: v.nombre.value.trim(), instagram: cuenta, comuna: v.comuna.value.trim(), sobre: v.sobre.value.trim(), terminos: conf.terminos });
          await actualizar();
        });
      });
      entra.addEventListener('submit', (e) => {
        e.preventDefault();
        conAviso($('button', entra), $('[role=status]', entra), 'Entrando…', async () => { await api.entrar(entra.elements.correo.value.trim(), entra.elements.clave.value); await actualizar(); });
      });
      $('#p-salir').addEventListener('click', async () => { await api.salir(); entra.hidden = false; ponerCuenta(true); $('#p-panel').hidden = true; await actualizar(); });

      let listas = null, lista = null, vista = '';
      const llenarListas = async () => {
        if (listas) return;
        listas = await api.listas();
        $('#s-aves').replaceChildren(...listas.aves.map((a) => el('option', { value: a.nombre })));
        $('#s-lugar').append(...listas.lugares.map((l) => el('option', { value: l.id }, `${l.nombre} (${l.region})`)));
      };
      const aveElegida = () => listas?.aves.find((a) => a.nombre.toLowerCase() === sube.elements.ave.value.trim().toLowerCase());
      const acomodar = () => {
        const delicada = !!aveElegida()?.delicada, { lugar, nota } = sube.elements;
        $('#s-delicada').hidden = !delicada; $('#s-nota').hidden = delicada;
        lugar.disabled = nota.disabled = delicada; if (delicada) lugar.value = nota.value = '';
        const l = listas?.lugares.find((x) => x.id === lugar.value);
        sube.elements.region.disabled = !!l; if (l) sube.elements.region.value = l.region;
      };
      sube.elements.tomada.max = hoy();
      sube.elements.ave.addEventListener('input', acomodar);
      sube.elements.lugar.addEventListener('change', acomodar);
      sube.elements.archivo.addEventListener('change', async () => {
        const a = sube.elements.archivo.files[0], dice = $('#s-dice'), previa = $('#s-previa');
        lista = null; previa.hidden = true; if (vista) URL.revokeObjectURL(vista); if (!a) { dice.textContent = ''; return; }
        dice.textContent = 'Preparando la foto…';
        try {
          const p = await preparar(a); if (sube.elements.archivo.files[0] !== a) return;
          lista = p; vista = URL.createObjectURL(p.chica); previa.src = vista; previa.hidden = false;
          dice.textContent = `${p.ancho} × ${p.alto}, ${(p.grande.size / 1e6).toFixed(1).replace('.', ',')} MB. Ya no lleva ubicación ni datos de la cámara.`;
        } catch (e) { sube.elements.archivo.value = ''; dice.textContent = explicar(e); }
      });
      sube.addEventListener('submit', (e) => {
        e.preventDefault(); const estadoSubir = $('[role=status]', sube);
        conAviso($('button[type=submit]', sube), estadoSubir, 'Subiendo…', async () => {
          const ave = aveElegida();
          if (!lista) throw new Aviso('Elige una foto y espera a que esté preparada.');
          if (!ave) throw new Aviso('Elige el ave de la lista.');
          if (!sube.elements.region.value) throw new Aviso('Elige el parque o la región.');
          const nota = sube.elements.nota.value.trim();
          if (/https?:|www\.|\d[.,]\d{3}|\d\s*°/i.test(nota)) throw new Aviso('La nota no puede llevar enlaces ni coordenadas.');
          await api.subir({ ...lista, ave: ave.id, tomada: sube.elements.tomada.value, nota, lugar: sube.elements.lugar.value || null, region: sube.elements.region.value, terminos: conf.terminos });
          sube.reset(); lista = null; $('#s-previa').hidden = true; $('#s-dice').textContent = ''; acomodar(); await pintarMias();
          estadoSubir.textContent = 'Recibida. La revisamos antes de publicarla.';
        });
      });

      const pintarMias = async () => {
        const fotos = await api.misFotos(), textos = { pendiente: 'En revisión', aprobada: 'Publicada', rechazada: 'No publicada' };
        const muroEl = $('#p-mias'); $('#p-sin-fotos').hidden = fotos.length > 0;
        muroEl.replaceChildren(...fotos.map((f) => {
          const im = el('img', { alt: f.ave_.nombre, width: f.ancho, height: f.alto }), aviso = el('span', { role: 'status' });
          if (f.estado !== 'rechazada') api.privada(f, 'chica').then((u) => { im.src = u; }).catch(() => {});
          const quitar = boton('Retirar', () => {
            if (quitar.dataset.seguro) conAviso(quitar, aviso, 'Retirando…', async () => { await api.retirar(f); await pintarMias(); });
            else { quitar.dataset.seguro = 1; quitar.textContent = 'Sí, retirar para siempre'; }
          }, 'boton claro chico');
          return el('figure', { className: 'foto' }, f.estado === 'rechazada' ? '' : im, el('figcaption', {}, el('b', {}, f.ave_.nombre), `${textos[f.estado]}. ${f.lugar_?.nombre || f.region}, ${cuando({ ...f, delicada: false })}`, f.motivo ? el('p', {}, f.motivo) : '', el('br'), quitar, aviso));
        }));
      };
      await actualizar();
      if (conf.demo) addEventListener('hashchange', actualizar);
    }

    // Panel para aprobar
    async function revisar() {
      const caja = $('#revisar'); if (!caja) return;
      const nada = (t) => el('p', { className: 'bajada' }, t);
      const bajadas = new Map(); // la grande de cada foto pendiente, para no bajarla de nuevo tras cada decisión
      const bajar = async (f) => {
        if (!bajadas.has(f.id)) { const archivo = await api.porRevisar(f); bajadas.set(f.id, { archivo, url: URL.createObjectURL(archivo) }); }
        return bajadas.get(f.id);
      };
      const pintar = async () => {
        if (!api.conSesion() || !(await api.yo()).admin) { caja.replaceChildren(el('h1', {}, 'Revisar'), nada('Esta página es solo para quienes administran Avistar.'), el('div', { className: 'botones' }, el('a', { className: 'boton', href: 'misfotos.html' }, 'Entrar'))); return; }
        const { personas, fotos } = await api.pendientes();
        const decide = () => { const aviso = el('p', { role: 'status' }); return [(b, t, f) => conAviso(b, aviso, t, async () => { await f(); await pintar(); }), aviso]; };
        caja.replaceChildren(el('h1', {}, 'Revisar'),
          el('h2', {}, `Personas (${personas.length})`), personas.length ? '' : nada('Nadie está esperando.'),
          el('div', { className: 'pila' }, ...personas.map((p) => {
            const [corre, aviso] = decide();
            const si = boton('Aprobar', () => corre(si, 'Aprobando…', () => api.decidirPersona(p.id, true))), no = boton('No aprobar', () => corre(no, 'Guardando…', () => api.decidirPersona(p.id, false)), 'boton claro');
            return el('article', { className: 'arma' }, el('h3', {}, p.nombre), el('p', {}, instagram(p.instagram), `, ${p.comuna}`), p.sobre ? el('p', {}, p.sobre) : '',
              el('p', {}, 'Aprueba solo si desde esa cuenta de Instagram te llegó el código ', el('b', {}, p.codigo), '.'), el('div', { className: 'botones' }, si, no), aviso);
          })),
          el('h2', {}, `Fotos (${fotos.length})`), fotos.length ? '' : nada('No hay fotos por revisar.'),
          el('div', { className: 'pila' }, ...fotos.map((f) => {
            const [corre, aviso] = decide(), im = el('img', { alt: f.ave_.nombre, width: f.ancho, height: f.alto });
            let vista = null;
            const motivo = el('select', { 'aria-label': 'Motivo' }, ...['¿Por qué no?', 'Se ve un nido, huevos o pichones.', 'El ave no se distingue bien.', 'El ave parece ser otra. Revísala y súbela de nuevo.', 'Se nota que el ave fue atraída o molestada.', 'La foto necesita más calidad.', 'La nota dice un lugar exacto o un nido. Súbela de nuevo sin eso.', 'Aparece una persona o un lugar que se puede reconocer.'].map((t, k) => el('option', { value: k ? t : '' }, t)));
            const si = boton('Publicar', () => corre(si, 'Publicando…', () => api.decidirFoto(f, true, '', vista.archivo)));
            si.disabled = true; im.addEventListener('load', () => { si.disabled = false; });
            bajar(f).then((v) => { vista = v; im.src = v.url; }).catch((e) => { aviso.textContent = explicar(e); });
            const no = boton('No publicar', () => (motivo.value ? corre(no, 'Guardando…', () => api.decidirFoto(f, false, motivo.value)) : (aviso.textContent = 'Elige el motivo. Se lo mostramos a quien la subió.')), 'boton claro');
            return el('article', { className: 'arma' }, el('button', { type: 'button', className: 'abre', 'aria-label': 'Ver en grande', onclick: () => vista && abrir(vista.url, vista.url, f.ave_.nombre, f.ave_.nombre) }, im),
              el('h3', {}, f.ave_.nombre), el('p', {}, `${f.fotografo_.nombre}, @${f.fotografo_.instagram}. `, f.lugar_?.nombre || `Solo región: ${f.region}`, f.ave_.delicada ? '. Ave delicada.' : '.', ` ${cuando({ ...f, delicada: false })}.`), f.nota ? el('p', {}, el('b', {}, 'Nota: '), f.nota) : '', si, motivo, no, aviso);
          })));
      };
      const parte = async () => { try { await pintar(); } catch (e) { caja.replaceChildren(el('p', { className: 'bajada' }, explicar(e))); } };
      await parte();
      if (conf.demo) addEventListener('hashchange', parte);
    }

    muro(); misFotos(); revisar();
    if (conf.demo) addEventListener('hashchange', () => { muro(); if (location.hash.startsWith('#de-')) galeria(location.hash.slice(4)); });
    else galeria(new URLSearchParams(location.search).get('de'));
  }

  return { limpiarJpeg, preparar, servidor, pantallas };
})();
if (window.PAJARERA) Pajarera.pantallas(window.PAJARERA.demo ? pajareraDemo(window.PAJARERA) : Pajarera.servidor(window.PAJARERA), window.PAJARERA);
