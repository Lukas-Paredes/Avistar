// Botones de la web de Avistar. No guarda ni envía nada.
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const marcar = (grupo, activo) => grupo.forEach((b) => b.setAttribute('aria-pressed', String(b === activo)));

  // ¿Quién canta?
  const audio = $('#canto'), tocar = $('#escuchar'), respuesta = $('#respuesta');
  if (audio) {
    tocar.addEventListener('click', () => {
      if (audio.paused) audio.play().catch(() => { respuesta.textContent = 'No se pudo reproducir el sonido.'; });
      else audio.pause();
    });
    audio.addEventListener('play', () => { tocar.textContent = 'Pausa'; });
    audio.addEventListener('pause', () => { tocar.textContent = 'Escuchar'; });
    const opciones = $$('[data-canta]');
    opciones.forEach((b) => b.addEventListener('click', () => {
      marcar(opciones, b);
      respuesta.textContent = b.dataset.canta === 'si'
        ? '¡Sí! Es el chucao. Se escucha mucho más de lo que se ve.' : 'Ese no es. Escucha otra vez.';
    }));
  }

  // El álbum: un parque, un mes y las aves muy probables. Marcar es de muestra y se olvida al cerrar.
  const laminas = $('#laminas');
  if (laminas) {
    const datos = JSON.parse($('#datos').textContent), mes = $('#mes'), cual = $('#parque'), vistas = new Set();
    const contar = (ids, p) => {
      const n = ids.filter((id) => vistas.has(id)).length;
      $('#llevas').textContent = !ids.length ? '' : n === ids.length ? `¡Página completa en ${p.nombre}!` : `Llevas ${n} de ${ids.length}`;
    };
    const pintar = () => {
      const p = datos.parques.find((x) => x.id === cual.value), ids = p.meses[+mes.value];
      $('#tapa').style.backgroundImage = p.foto ? `linear-gradient(#1e2b5700 25%,#1e2b57f2 80%),url("${p.foto}")` : '';
      laminas.replaceChildren(...ids.map((id) => {
        const b = document.createElement('button'), t = document.createElement('b'), i = new Image(), s = document.createElement('span');
        b.type = 'button'; b.className = 'lamina'; t.textContent = datos.aves[id].nombre;
        i.src = datos.aves[id].foto; i.alt = ''; s.className = 'vista'; s.textContent = 'La vi';
        const poner = () => { b.setAttribute('aria-pressed', String(vistas.has(id))); };
        b.addEventListener('click', () => { if (!vistas.delete(id)) vistas.add(id); poner(); contar(ids, p); });
        poner(); b.append(t, i, s); return b;
      }));
      contar(ids, p);
      $('#sin-aves').hidden = ids.length > 0;
    };
    mes.value = String(new Date().getMonth());
    mes.addEventListener('change', pintar); cual.addEventListener('change', pintar);
    pintar();
  }

  // Formularios: arman un mensaje para copiar y mandar por Instagram
  $$('form[data-arma]').forEach((form) => {
    const salida = $('output', form), aviso = $('[role=status]', form), si = $('[type=checkbox]', form);
    const v = (n) => form.elements[n].value.trim() || '…';
    const armar = () => {
      salida.textContent = form.dataset.arma === 'fotografo'
        ? `Hola, Avistar. Soy ${v('nombre')} (@${v('cuenta').replace(/^@/, '')}), de ${v('comuna')}, y quiero estar en el muro con mi foto de ${v('ave')}.`
          + (si.checked ? '\n\nLa foto es mía. Autorizo a Avistar a usarla en la app, la web y sus redes, también con fines comerciales, siempre con mi nombre y mi cuenta, según sus términos.' : '')
        : `Hola, Avistar. Soy ${v('nombre')}, de ${v('negocio')} (${v('tipo').toLowerCase()}), en ${v('comuna')}. ${form.elements.registro?.value.trim() ? `Tengo ${form.elements.registro.value.trim()}. ` : ''}Quiero sumarme y me gustaría conversar.`;
    };
    // Súmate: la puerta que tocas deja elegido quién eres
    $$('[data-tipo]').forEach((a) => a.addEventListener('click', () => { if (form.elements.tipo) { form.elements.tipo.value = a.dataset.tipo; armar(); } }));
    form.addEventListener('input', () => { armar(); aviso.textContent = ''; });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); armar();
      try {
        await navigator.clipboard.writeText(salida.textContent);
        aviso.textContent = 'Copiado. Ahora abre Instagram y pégalo en un mensaje a @avistar.app.';
      } catch {
        getSelection().selectAllChildren(salida);
        aviso.textContent = 'Mantén apretado el mensaje para copiarlo y mándalo a @avistar.app.';
      }
    });
    armar();
  });
}
