// La Pajarera de mentira, solo para la vista previa (armar_web.py --vista). No se publica en la web.
// Las fotos son libres y llevan su autor. Quien mira hace de fotógrafo y de admin, y nada se guarda ni se envía.
function pajareraDemo() {
  const base = JSON.parse(document.getElementById('demo').textContent);
  const YO = 'yo', espera = () => new Promise((r) => setTimeout(r, 250));
  let dentro = false, ficha = null;
  const ave = (id) => base.aves.find((a) => a.id === id), lugar = (id) => base.lugares.find((l) => l.id === id) || null;
  const persona = { id: 'ejemplo', nombre: 'Perfil de ejemplo', instagram: 'avistar.app', comuna: 'Puerto Montt', sobre: 'Así se ve un perfil. Las fotos son de ejemplo, con licencia libre y su autor indicado.', estado: 'aprobado' };
  const pone = (f, dueno, estado) => ({ id: f.id, fotografo: dueno, ave: f.id, lugar: null, region: 'Los Lagos', tomada: '2026-11-15', nota: 'Nota de ejemplo: aquí quien tomó la foto cuenta algo del ave.', ancho: f.medidas[0], alto: f.medidas[1], estado, motivo: '', url: f.foto, credito: `Foto de ejemplo: ${f.autor}, ${f.licencia}`, aleteos: 0 });
  const fotos = base.fotos.map((f, k) => pone(f, 'ejemplo', k ? 'aprobada' : 'pendiente'));
  const personas = () => [persona, ficha].filter(Boolean), duena = (f) => personas().find((p) => p.id === f.fotografo);
  const completa = (f) => ({ ...f, ave_: ave(f.ave), lugar_: lugar(f.lugar), fotografo_: duena(f) });
  const publica = (f) => { const p = duena(f); return { ...f, ave_nombre: ave(f.ave).nombre, delicada: ave(f.ave).delicada, lugar: lugar(f.lugar)?.nombre, autor: p.nombre, instagram: p.instagram }; };
  const visibles = (de) => fotos.filter((f) => f.estado === 'aprobada' && (!de || duena(f).instagram === de)).map(publica);
  const conCuenta = (p) => ({ ...p, fotos: visibles(p.instagram).length });
  return {
    foto: (f, cual) => (cual === 'grande' && f.urlGrande) || f.url,
    perfiles: async () => personas().map(conCuenta).filter((p) => p.fotos),
    perfil: async (de) => personas().filter((p) => p.instagram === de && p.estado === 'aprobado').map(conCuenta)[0],
    galeria: async (de) => visibles(de),
    listas: async () => base,
    donde: async () => base.donde,
    aletear: async (id, de, si) => { const f = fotos.find((x) => x.id === id); f.aleteos += si ? 1 : -1; return f.aleteos; },
    conSesion: () => dentro,
    entrar: async () => { await espera(); dentro = true; },
    registrar: async () => { await espera(); dentro = true; },
    salir: async () => { dentro = false; },
    yo: async () => ({ fotografo: ficha, admin: true }),
    postular: async (d) => { ficha = { ...d, id: YO, codigo: 'A1B2C3', estado: 'pendiente' }; },
    misFotos: async () => fotos.filter((f) => f.fotografo === YO).map(completa).reverse(),
    subir: async ({ grande, chica, ...f }) => { await espera(); fotos.push({ id: crypto.randomUUID(), fotografo: YO, estado: 'pendiente', motivo: '', aleteos: 0, ...f, url: URL.createObjectURL(chica), urlGrande: URL.createObjectURL(grande) }); },
    retirar: async (f) => { fotos.splice(fotos.findIndex((x) => x.id === f.id), 1); },
    porRevisar: async (f) => (await fetch(f.urlGrande || f.url)).blob(),
    async privada(f, cual) { return this.foto(f, cual); },
    pendientes: async () => ({ personas: personas().filter((p) => p.estado === 'pendiente'), fotos: fotos.filter((f) => f.estado === 'pendiente').map(completa) }),
    decidirPersona: async (id, si) => { await espera(); ficha.estado = si ? 'aprobado' : 'rechazado'; },
    decidirFoto: async (f, si, motivo = '') => { await espera(); Object.assign(fotos.find((x) => x.id === f.id), { estado: si ? 'aprobada' : 'rechazada', motivo }); },
  };
}
