/* ==========================================================================
   Dossier · plantilla HTML.
   Recibe el contenido (contenido/dossier.json), los datos del sitio y un
   contexto con las fotos ya procesadas, y devuelve el HTML completo de cada
   página: el inicio (/) y las páginas del recorrido (/encuentros/, …).
   Cada bloque dice en qué página va con `pagina`; sin ese campo, va al inicio.
   Reproduce el marcado del dossier original sin el modo edición.
   ========================================================================== */
import { icono } from '../compartido/iconos.mjs';

export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const limpio = (t) => String(t || '').replace(/[​ ]/g, ' ').replace(/\s+/g, ' ').trim();
export const slug = (t) => limpio(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const parrafos = (s) => String(s || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
const pad = (n) => ('0' + n).slice(-2);

/** Páginas del recorrido (además del inicio). Las que llevan `oculta: true` no se publican ni aparecen en el menú;
    su contenido queda guardado en dossier.json y vuelven con solo borrar ese campo. */
export const paginasDossier = (c) => ((c.recorrido && c.recorrido.paginas) || []).filter((p) => !p.oculta);
export const paginasOcultas = (c) => ((c.recorrido && c.recorrido.paginas) || []).filter((p) => p.oculta);
/** Ruta de una página: '/' para el inicio, '/slug/' para las demás. */
export const rutaPagina = (slugPag) => (slugPag ? `/${slugPag}/` : '/');

/** Lista de fotos y videos que el build tiene que procesar antes de renderizar. */
export function mediosDossier(c) {
  const lista = [];
  for (const p of (c.recorrido && c.recorrido.paginas) || []) if (p.sticker) lista.push(p.sticker);
  const ocultas = new Set(paginasOcultas(c).map((p) => p.slug));
  for (const b of c.blocks) {
    if (ocultas.has(b.pagina)) continue;
    if (b.imgs) lista.push(...b.imgs);
    if (b.side) lista.push(b.side);
    if (b.pegatinas) lista.push(...b.pegatinas);
    if (b.dibujos) lista.push(...b.dibujos);
    if (b.cinta) lista.push(b.cinta);
    if (b.fondo) lista.push(b.fondo);
    if (b.portada) lista.push(b.portada);
    if (b.fotos || b.pase) for (const x of b.steps || []) if (x.foto) lista.push(x.foto);
    if (b.fondoAncho) lista.push(b.fondoAncho);
    if (b.ancha) lista.push(b.ancha);
    if (b.foto) lista.push(b.foto);
    if (b.type === 'faq' && b.otra && b.otra.foto) lista.push(b.otra.foto);
    if ((b.type === 'sumate' || b.type === 'text') && b.sticker) lista.push(b.sticker);
    if (b.type === 'ciclos') {
      if (b.chiqueten) lista.push(b.chiqueten);
      for (const z of b.ciclos || []) { if (z.sticker) lista.push(z.sticker); for (const l of z.libros || []) if (l.img) lista.push(l.img); }
    }
  }
  return lista;
}

/** Menú de tres puntitos: Inicio y una entrada por página del recorrido (pedido de Coco,
    28/11/2026: Inicio · Sobre el club · Detalles · Alianzas). Igual en todas las páginas. */
export function seccionesMenu(c) {
  const items = [{ t: 'Inicio', id: 'inicio', pagina: null }];
  for (const p of paginasDossier(c)) items.push({ t: p.menu || p.nombre, id: 'inicio', pagina: p.slug });
  return items;
}

/** Ancla de cada bloque de texto con etiqueta (#sobre-el-club, #la-experiencia…), única por página. */
function anclas(c) {
  const usados = new Set(['inicio', 'contacto', 'sumate', 'recorrido']);
  const mapa = new Map();
  c.blocks.forEach((b, i) => {
    const t = limpio(b.eb);
    if ((b.type === 'text' || b.type === 'manif') && t) {
      let id = slug(t) || 'seccion-' + i, base = id, n = 2;
      while (usados.has(id)) id = base + '-' + n++;
      usados.add(id);
      mapa.set(i, id);
    }
  });
  return mapa;
}

const SIZES = {
  full: '100vw',
  bleed: '100vw',
  duo: '50vw',
  side: '(min-width:860px) 50vw, 100vw',
};

function textBlock(b, id, ctx) {
  const th = b.theme || 'crema';
  let h = '';
  if (b.eb) h += `<div class="eyebrow${th === 'crema' ? ' color-bordo' : ''}">${esc(b.eb)}</div>`;
  // `sticker`: dibujo chico parado sobre el borde de abajo de la frase en Trazo, a la derecha.
  const stkT = b.sticker ? `<span class="frase-stk" aria-hidden="true">${ctx.media(b.sticker, { sizes: '160px', lazy: true })}</span>` : '';
  // `escribe`: la frase en Trazo se va escribiendo palabra por palabra, de izquierda a derecha.
  let espera = 0.2;
  const escrita = b.escribe ? esc(b.phrase || '').trim().split(/\s+/).map((w) => { const dura = b.encoge ? Math.max(0.12, w.length * 0.032) : Math.max(0.28, w.length * 0.095); const s = `<span class="pal" style="--d:${espera.toFixed(2)}s;--t:${dura.toFixed(2)}s">${w}</span>`; espera += dura * 0.92; return s; }).join(' ') : '';
  if (b.phrase && b.escribe) h += `<p class="trazo big-phrase escribe">${escrita}</p>`;
  else if (b.phrase) h += b.sticker ? `<div class="frase-st"><p class="trazo big-phrase">${esc(b.phrase)}</p>${stkT}</div>` : `<p class="trazo big-phrase">${esc(b.phrase)}</p>`;
  // con `escribe`, el título aparece después de la frase, subiendo palabra por palabra; la foto, recién después.
  let finTitulo = espera;
  if (b.h2 && b.escribe) {
    h += `<h2 class="suben">${esc(b.h2).split(' ').map((w, i) => `<span class="sube" style="--d:${(b.encoge ? espera - 0.25 + i * 0.06 : espera + 0.15 + i * 0.13).toFixed(2)}s">${w}</span>`).join(' ')}</h2>`;
    finTitulo = espera + 0.15 + b.h2.split(' ').length * 0.13 + 0.5;
  } else if (b.h2) h += `<h2>${esc(b.h2)}</h2>`;
  if (b.lead) h += `<p class="lead">${esc(b.lead)}</p>`;
  h += parrafos(b.body).map((p) => `<p>${esc(p)}</p>`).join('');
  // `portada`: foto grande arriba del recuadro (en compu, a la izquierda y tan alta como el texto con su recuadro).
  // con `foto` en cada propuesta, la foto cambia junto con el recuadro (la primera es la portada).
  if (b.portada) h += `<figure class="pase-foto rv">${(b.pase ? b.steps || [] : [{}]).map((x, k) => `<span class="pf${k ? '' : ' on'}">${ctx.media((k && x.foto) || b.portada, { sizes: '(min-width:1040px) 600px, (min-width:760px) 860px, 100vw', lazy: true })}</span>`).join('')}</figure>`;
  const steps = b.steps || [];
  /* `pase`: los puntos de a uno en un mismo recuadro que va pasando (solo, tocando o deslizando). */
  if (steps.length && b.pase) {
    h += `<div class="pase"><div class="pase-escena"><ul class="pase-lista">` +
      steps.map((x, k) => `<li${k ? '' : ' class="on"'}><b>${esc(x.t || '')}</b><p>${esc(x.d || '')}</p></li>`).join('') +
      `</ul></div><div class="pase-rayas">${steps.map((x, k) => `<button type="button"${k ? '' : ' class="on"'} aria-label="${esc(x.t || String(k + 1))}"><i></i></button>`).join('')}</div></div>`;
  } else if (steps.length) {
    const mk = b.mk || 'num';
    // `fotos: 'bento'`: cada punto con `foto` se vuelve una tarjeta que gira, con su foto.
    h += `<ul class="steps${mk !== 'num' ? ' mk' : ''}${b.fotos ? ' f-' + esc(b.fotos) : ''}">`;
    steps.forEach((x, k) => {
      const n = mk === 'gato' ? `<span class="n mk-gato"><img src="${ctx.url.isologo}" alt="" width="20" height="13"></span>`
        : mk === 'punto' ? '<span class="n mk-punto"></span>'
        : mk === 'cuadro' ? '<span class="n mk-cuadro"></span>'
        : `<span class="n">${pad(k + 1)}</span>`;
      const foto = b.fotos && x.foto
        ? `<figure class="paso-foto"${x.foto.pos ? ` style="--pos:${esc(x.foto.pos)}"` : ''}><span class="paso-marco">${ctx.media(x.foto, { sizes: '(min-width:860px) 50vw, 100vw', lazy: true })}</span>` +
          `<figcaption class="franja">${x.t ? `<b>${esc(x.t)}</b>` : ''}<span class="mas" aria-hidden="true"><img src="${ctx.url.isologo}" alt="" width="32" height="21"></span></figcaption></figure>`
        : '';
      // Tarjeta que gira: la foto unida a una franja negra con el título; del otro lado, solo el texto (opción B, elegida por Luz el 4/12/2026).
      h += foto
        ? `<li class="confoto"><div class="giro"><div class="gira">${foto}<div class="dorso">${x.d ? `<p>${esc(x.d)}</p>` : ''}</div></div></div></li>`
        : `<li>${n}<div>${x.t ? `<b>${esc(x.t)}</b>` : ''}${x.d ? `<span>${esc(x.d)}</span>` : ''}</div></li>`;
    });
    h += '</ul>';
  }
  h += parrafos(b.after).map((p) => `<p class="honest">${esc(p)}</p>`).join('');
  if (b.note) h += b.noteCursiva ? `<p class="note cursiva">${esc(b.note).split(' ').map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ')}</p>` : `<p class="note">${esc(b.note)}</p>`;
  /* Botones de web dentro del bloque (`botones`: [{ t, href, estilo: 'linea' }]): llevan a otra página o sección. */
  if (Array.isArray(b.botones) && b.botones.length) {
    h += `<div class="acciones">${b.botones.map((x) => `<a class="btn${x.estilo === 'linea' ? ' linea' : ''}" href="${esc(x.href || '#')}">${esc(x.t || '')} ${icono('fl', 'fl')}</a>`).join('')}</div>`;
  }
  // `sideEntera`: la foto del costado se ve completa y más chica (sin recorte), sobre el fondo del bloque.
  const fotoLado = b.side ? ctx.media(b.side, { sizes: b.sideEntera ? '(min-width:860px) 420px, 100vw' : SIZES.side, lazy: true }) : '';
  // `sideLlena`: la foto del costado llena su mitad de borde a borde (en celu, cuadrada a todo el ancho).
  const side = !b.side ? ''
    : b.sideLlena ? `<figure class="side rv llena">${fotoLado}</figure>`
    // `descubre`: la foto aparece desde el blanco la primera vez que se ve, y ya queda.
    : `<figure class="side ${b.descubre ? 'descubre' : 'rv'}${b.sideEntera ? ' entera' : ''}"${b.descubre ? ` data-espera="${finTitulo.toFixed(2)}"` : ''}>${fotoLado}</figure>`;
  // `compacto`: frase en una línea arriba y, debajo, el saludo a la izquierda y la foto a la derecha (también en celu).
  const cls = (side ? ' has-side' : '') + (side && b.compacto ? ' compacto' : '') + (b.pase ? ' con-pase' : '');
  const idAttr = id ? ` id="${id}"` : '';
  // `encoge`: la foto del costado arranca difuminada detrás de la bienvenida, a toda la pantalla, y al bajar se achica y queda nítida en un cuadro.
  if (b.encoge && b.side) return `<section class="encoge"${idAttr}><div class="enc-escena"><figure class="enc-foto">${ctx.media(b.side, { sizes: '100vw', lazy: false })}</figure><div class="enc-velo"></div><div class="text">${h}</div></div></section>`;
  // `centro`: frases al medio, centradas, con un dibujo arriba. Con `dibujos`, varios van pasando de a uno en el mismo lugar.
  if (b.centro) {
    const dib = b.dibujos ? `<figure class="inter-stk dibujos" aria-hidden="true">${b.dibujos.map((x, k) => `<span${k ? '' : ' class="on"'}>${ctx.media(x, { sizes: '200px', lazy: true })}</span>`).join('')}</figure>`
      : b.sticker ? `<figure class="inter-stk rv" aria-hidden="true">${ctx.media(b.sticker, { sizes: '140px', lazy: true })}</figure>` : '';
    const medio = `<section class="text inter"${idAttr}>${dib}${h}</section>`;
    // `fondo`: foto difuminada detrás de las frases.
    return b.fondo ? `<div class="inter-banda"><figure class="inter-fondo" aria-hidden="true">${ctx.media({ ...b.fondo, alt: '' }, { sizes: '100vw', lazy: true })}</figure>${medio}</div>` : medio;
  }
  // `pegatinas`: al costado del texto (abajo en celu), los stickers animados pasan de a uno; con las flechas, tocando o deslizando van más rápido.
  if (Array.isArray(b.pegatinas) && b.pegatinas.length) {
    const peg = `<div class="peg" role="group" aria-label="Stickers animados del club"><div class="peg-escena">` +
      b.pegatinas.map((m, k) => `<figure class="pg${k ? '' : ' on'}">${ctx.media(m, { sizes: '(min-width:860px) 50vw, 100vw', lazy: true })}</figure>`).join('') +
      `</div><button type="button" class="peg-fl ant" aria-label="Sticker anterior">${icono('fl', 'fl')}</button><button type="button" class="peg-fl sig" aria-label="Sticker siguiente">${icono('fl', 'fl')}</button>` +
      `<div class="peg-rayas">${b.pegatinas.map((m, k) => `<button type="button"${k ? '' : ' class="on"'} aria-label="Sticker ${k + 1}"><i></i></button>`).join('')}</div></div>`;
    return `<section class="tbordo${th === 'frambuesa' ? ' fram' : ''} con-peg"${idAttr}><div class="text">${h}</div>${peg}</section>`;
  }
  if (th === 'negro') return `<section class="offer${cls}"${idAttr}><div class="text">${h}</div>${side}</section>`;
  // frambuesa: mismo bloque que el bordó pero en #953651, para que contraste con el pie bordó.
  if (th === 'bordo' || th === 'frambuesa') return `<section class="tbordo${th === 'frambuesa' ? ' fram' : ''}${cls}"${idAttr}><div class="text">${h}</div>${side}</section>`;
  // rosa: bloque con fondo rosa viejo y letra negra, para cortar tanto crema (pedido de Luz, 30/11/2026).
  // verde: fondo verde petróleo y letra crema (Luz, 30/11/2026).
  if (th === 'verde') return `<section class="tverde${cls}"${idAttr}><div class="text">${h}</div>${side}</section>`;
  if (th === 'rosa') return `<section class="trosa${cls}"${idAttr}><div class="text">${h}</div>${side}</section>`;
  if (side) return `<section class="tcrema${cls}"${idAttr}><div class="text">${h}</div>${side}</section>`;
  return `<section class="text"${idAttr}>${h}</section>`;
}

/* Cita. Opciones: theme "negro" (fondo negro, firma rosa), cita (en Trazo y entre comillas),
   chico (menos aire, como un corte) y firma "credito" (la misma firma del pie: "Por Luz A. Zapata · …"). */
function manifBlock(b, id, c, ctx) {
  const idAttr = id ? ` id="${id}"` : '';
  const cls = 'manif' + (b.theme === 'negro' ? ' negro' : '') + (b.theme === 'crema' ? ' crema' : '') + (b.theme === 'bordo' ? ' bordo' : '') + (b.chico ? ' chico' : '') + (b.cita ? ' cita' : '');
  const texto = b.cita ? `“${esc(b.q || '')}”` : esc(b.q || '');
  const z = (c && c.close) || {};
  const firma = b.firma === 'credito'
    ? `<div class="firma credito">${z.name ? '<span class="por">Por </span>' : ''}<b class="who">${esc(z.name || '')}</b>${z.name && z.role ? '<span> · </span>' : ''}<span>${esc(z.role || '')}</span></div>`
    : (b.firma ? `<div class="firma">${esc(b.firma)}</div>` : '');
  // `foto`: retrato cuadrado de quien firma, al costado del texto (si no hay foto, el bloque queda como antes).
  const conFoto = !!(b.foto && ctx);
  // `cita2`: segunda frase en Trazo; las dos se escriben una después de la otra.
  let espera = 0.2;
  const escribir = (t) => t.split(' ').map((w) => { const dura = Math.max(0.22, w.length * 0.07); const s = `<span class="pal" style="--d:${espera.toFixed(2)}s;--t:${dura.toFixed(2)}s">${w}</span>`; espera += dura * 0.9; return s; }).join(' ');
  let citas;
  if (b.cita2) {
    const una = escribir(texto);
    espera += 0.7;
    citas = `<div class="escribe citas"><blockquote class="trazo">${una}</blockquote><p class="trazo cita2">${escribir(esc(b.cita2))}</p></div>`;
  } else citas = `<blockquote${b.cita ? ' class="trazo"' : ''}>${texto}${b.qa ? ` <em>${esc(b.qa)}</em>` : ''}</blockquote>`;
  const cuerpo = `${b.eb ? `<div class="eyebrow">${esc(b.eb)}</div>` : ''}${citas}${firma}`;
  // con `cita2` el orden es: la primera frase, la foto y, debajo, la segunda frase con la firma.
  if ((b.cita2 || b.grande) && b.foto && ctx) {
    espera = 0.2;
    const q1 = escribir(texto); const finQ1 = espera;
    espera = 0.35;
    const q2 = b.cita2 ? `<p class="trazo cita2 escribe">${escribir(esc(b.cita2))}</p>` : '';
    return `<section class="${cls} con-foto doble${b.cita2 ? '' : ' sola'}"${idAttr}><div class="text"><div class="q1">${b.cita2 ? `<div class="escribe"><blockquote class="trazo">${q1}</blockquote></div>` : `<blockquote class="trazo">${texto}</blockquote>`}</div>` +
      /* sin segunda frase, la foto está de entrada: si esperaba a que se escribiera la cita, tardaba en salir (Luz, 4/12/2026) */
      `<figure class="foto-autora${b.cita2 ? ` descubre" data-espera="${(finQ1 * 0.85).toFixed(2)}` : ''}">${ctx.media(b.foto, { sizes: '(min-width:860px) 50vw, 100vw', lazy: !!b.cita2 })}</figure>` +
      `<div class="q2">${q2}${firma}</div></div></section>`;
  }
  const foto = conFoto ? `<figure class="foto-autora rv">${ctx.media(b.foto, { sizes: '(min-width:760px) 300px, 40vw', lazy: true })}</figure>` : '';
  return `<section class="${cls}${conFoto ? ' con-foto' : ''}"${idAttr}><div class="text">${conFoto ? `<div class="cuerpo">${cuerpo}</div>` : cuerpo}${foto}</div></section>`;
}

/* ---------- Frase grande que deja su lugar a una foto (tipo `frasefoto`) ---------- */
function frasefotoBlock(b, id, ctx) {
  let n = 0;
  const pares = (b.lineas || []).map((par) => `<span class="ff-par">${par.map((t) => `<span class="ff-lin" style="--i:${n++}">${esc(t)}</span>`).join(' ')}</span>`).join(' ');
  const frase = `<p class="ff-frase">${pares}</p>`;
  // `fotoPrimero`: se ve la foto y al bajar deja su lugar a la frase (sin él, al revés).
  const foto = b.foto ? `<figure class="ff-foto${b.ancha ? ' hay-ancha' : ''}"><span class="alta">${ctx.media(b.foto, { sizes: b.fotoPrimero ? '100vw' : '134vw', lazy: true })}</span>` +
    (b.ancha ? `<span class="ancha">${ctx.media(b.ancha, { sizes: '100vw', lazy: true })}</span>` : '') + '</figure>' : '';
  return `<section class="ff${b.fotoPrimero ? ' antes' : ''}" id="${id || 'el-jardin'}"><div class="ff-escena">${b.fotoPrimero ? foto + frase : frase + foto}</div></section>`;
}

/* ---------- Ciclos de lectura (tipo `ciclos`) ----------
   Tres recuadros apilados (Un jardín, Un gato, Una vida). Cada uno se abre con su explicación y un cuadro donde pasan
   las tapas de sus libros, solas y al tocar (el movimiento está en dossier.js). Sin JavaScript todo queda abierto
   y a la vista. Cada tapa lleva en el alt el título y el autor, para que Google las encuentre. */
function ciclosBlock(b, id, ctx) {
  const frase = esc(b.phrase || '').split(/\n/).join(' <br>');
  let h = `<section class="cic" id="${id || 'ciclos'}"><div class="cic-cab rv">` +
    (b.eb ? `<div class="eyebrow color-bordo">${esc(b.eb)}</div>` : '') +
    (frase ? `<h2 class="trazo">${frase}</h2>` : '') +
    (b.intro ? `<p class="intro">${esc(b.intro)}</p>` : '') + '</div><div class="cic-lista">';
  for (const z of b.ciclos || []) {
    const cid = 'ciclo-' + slug(z.n);
    const libros = z.libros || [];
    h += `<article class="ciclo col-${esc(z.color || 'verde')}" id="${cid}">` +
      `<h3 class="cab-h"><button class="cabeza" type="button" id="${cid}-b" aria-expanded="false" aria-controls="${cid}-p"><span class="t trazo">${esc(z.n)}</span>` +
      (z.sticker ? `<span class="stk" aria-hidden="true">${ctx.media(z.sticker, { sizes: '96px', lazy: true })}</span>` : '') + '</button></h3>' +
      `<div class="panel" id="${cid}-p" role="region" aria-labelledby="${cid}-b"><p class="desc">${esc(z.d)}</p><div class="col"><div class="marco">` +
      libros.map((l, k) => `<div class="slide${k === 0 ? ' on' : ''}${l.ajuste === 'estirar' ? ' estirar' : ''}">${ctx.media(l.img, { sizes: '(min-width:860px) 250px, 308px', lazy: true })}</div>`).join('') +
      '<div class="zona izq" data-d="-1" aria-hidden="true"></div><div class="zona der" data-d="1" aria-hidden="true"></div></div>' +
      `<div class="puntos" aria-hidden="true">${libros.map(() => '<i><b></b></i>').join('')}</div>` +
      '<button class="sr" type="button" data-d="-1">Libro anterior</button><button class="sr" type="button" data-d="1">Libro siguiente</button></div></div></article>';
  }
  return h + '</div>' + (b.nota ? `<p class="cic-nota">${esc(b.nota)}</p>` : '') + '</section>';
}

/* ---------- Preguntas frecuentes (tipo `faq`) ----------
   Lista de preguntas desplegables (<details>, sin JavaScript). Las mismas preguntas y respuestas van como FAQPage
   en los datos para buscadores (ver renderDossier), así Google puede mostrarlas. */
function faqBlock(b, id, sitio, ctx) {
  let h = `<section class="text faq" id="${id || 'preguntas-frecuentes'}">` +
    (b.h2 ? `<h2>${esc(b.h2)}</h2>` : '') +
    '<div class="faq-lista">';
  // Pregunta clara con una flechita a la derecha; la respuesta se abre en un panel rosa suave.
  for (const x of b.items || []) {
    h += `<details><summary><span class="q">${esc(x.q)}</span><i class="flecha" aria-hidden="true"></i></summary><div class="resp"><p>${esc(x.a)}</p></div></details>`;
  }
  h += '</div>';
  // "otra": una línea y un botón a WhatsApp para quien se quedó con otra duda.
  if (b.otra && sitio && sitio.whatsapp) {
    const wa = `https://wa.me/${sitio.whatsapp}?text=${encodeURIComponent(b.otra.mensaje || '')}`;
    h += `<div class="faq-otra"><div class="fo-texto">${b.otra.titulo ? `<h3>${esc(b.otra.titulo)}</h3>` : ''}${b.otra.texto ? `<p>${esc(b.otra.texto)}</p>` : ''}<div class="acciones"><a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">${icono('wa', 'fl')} ${esc(b.otra.boton || 'Escribinos por WhatsApp')}</a></div></div>${b.otra.foto ? `<figure class="fo-foto">${ctx.media(b.otra.foto, { sizes: '(min-width:860px) 490px, 100vw', lazy: true })}</figure>` : ''}</div>`;
  }
  return h + '</section>';
}

/* ---------- recorrido: un recuadro que lleva a la página siguiente ----------
   Recuadro crema con borde, bordó o negro, con rótulo, frase en Trazo, dos líneas y
   un botón con flecha. Al tocarlo se corre 8 px a la derecha, como los links de la bio. */
function recuadro(p, ctx) {
  const th = p.theme || 'crema';
  const gato = p.mk === 'gato' ? `<span class="n mk-gato"><img src="${ctx.url.isologo}" alt="" width="20" height="13"></span>` : '';
  const stk = p.sticker ? `<span class="card-stk" aria-hidden="true">${ctx.media(p.sticker, { sizes: '110px', lazy: true })}</span>` : '';
  return `<a class="card c-${th}${p.sticker ? ' con-stk' : ''}" href="${rutaPagina(p.slug)}">${stk}${gato}` +
    (p.eb ? `<span class="eyebrow">${esc(p.eb)}</span>` : '') +
    (p.phrase ? `<span class="trazo">${esc(p.phrase)}</span>` : '') +
    (p.body ? `<span class="d">${esc(p.body)}</span>` : '') +
    `<span class="btn">${esc(p.boton || p.nombre || 'Ver más')} ${icono('fl', 'fl')}</span></a>`;
}

/* El recorrido es una cadena: el inicio (pagina = null) lleva a la primera página, cada
   página a la siguiente y la última solo al contacto. Si la página destino tiene `intro`,
   va un título arriba del recuadro. En las páginas se suma "Volver al inicio". */
function seguirBlock(c, pagina, ctx) {
  const r = c.recorrido || {};
  const pags = paginasDossier(c);
  const k = pagina ? pags.findIndex((p) => p.slug === pagina.slug) : -1;
  const sigP = pags[k + 1];
  const sig = sigP && sigP.sinRecuadro ? null : sigP; // una página con sinRecuadro no tiene recuadro que lleve hacia ella (se llega por el menú)
  // Sin página siguiente no va nada: en el inicio no corresponde y en la última (Alianzas) la foto
  // tiene que quedar pegada al pie, sin la franja de "Volver al inicio" (pedido de Coco).
  if (!sig) return '';
  let h = `<section class="seguir" id="recorrido">`;
  if (sig) {
    if (sig.intro && (sig.intro.eb || sig.intro.h2)) {
      h += `<div class="text">${sig.intro.eb ? `<div class="eyebrow color-bordo">${esc(sig.intro.eb)}</div>` : ''}${sig.intro.h2 ? `<h2>${esc(sig.intro.h2)}</h2>` : ''}</div>`;
    }
    h += recuadro(sig, ctx);
  }
  if (pagina) h += `<a class="volver" href="/">${esc(r.volver || 'Volver al inicio')}</a>`;
  return h + `</section>`;
}

const PALETTE = '<div class="palette rv">' +
  '<div class="sw" style="background:#F1F0EB;outline:1px solid rgba(1,1,1,.12);outline-offset:-1px"><b>Crema</b>#F1F0EB</div>' +
  '<div class="sw" style="background:#010101;color:#F1F0EB"><b>Negro</b>#010101</div>' +
  '<div class="sw" style="background:#70293C;color:#F1F0EB"><b>Bordó</b>#70293C</div>' +
  '<div class="sw" style="background:#016D71;color:#F1F0EB"><b>Verde petróleo</b>#016D71</div>' +
  '<div class="sw" style="background:#953651;color:#F1F0EB"><b>Frambuesa</b>#953651</div>' +
  '<div class="sw" style="background:#BE9BA5;color:#010101"><b>Rosa viejo</b>#BE9BA5</div></div>';
const FONTS = '<div class="type rv">' +
  '<div><div class="lbl">Trazo · letra propia</div><div class="aa trazo">Aa</div><div class="smp trazo">nos vemos entre las flores</div></div>' +
  '<div><div class="lbl">Gabarito · textos</div><div class="aa" style="font-weight:800">Aa</div><div class="smp" style="font-weight:500">Encuentro Nº 01 · Sábado 17 h · Villa Allende</div></div></div>';

/* Portada del inicio: gato + logotipo que se escribe. */
function portada(c, ctx) {
  return `<header class="cover" id="inicio">` +
    (c.cover.eb ? `<h1 class="eyebrow">${esc(c.cover.eb)}${c.cover.place ? `<span class="vh"> en ${esc(c.cover.place.replace(' · ', ', '))}</span>` : ''}</h1>` : '') +
    `<div class="mark"><span class="cat-box"><img class="cat" src="${ctx.url.catQuieto}" alt="Gato negro, isologo del club" width="${ctx.cat.width}" height="${ctx.cat.height}" fetchpriority="high"><img class="cat-anim" alt="" aria-hidden="true" width="${ctx.cat.width}" height="${ctx.cat.height}" hidden></span>` +
    `<svg class="name" role="img" aria-label="El jardín de los gatos negros" viewBox="${ctx.logo.viewBox}" fill="currentColor">${ctx.logo.interior}</svg></div>` +
    `<div class="down">${c.cover.place ? `<div class="pl">${esc(c.cover.place)}</div>` : ''}<span aria-hidden="true">↓</span></div></header>\n`;
}

/* Cabecera chica de las páginas del recorrido: el gato (vuelve al inicio) y el nombre de la página. */
function cabecera(c, pagina, ctx) {
  const titulo = `${esc(c.cover.eb || '')}${c.cover.eb && pagina.nombre ? ' · ' : ''}${esc(pagina.nombre || '')}`;
  /* en la cinta va solo el club y la zona; el nombre de la página queda en el h1 para buscadores */
  const tramo = `<span>${esc([c.cover.eb, c.cover.place].filter(Boolean).join(' · '))} ·&#32;</span>`.repeat(4);
  return `<header class="top" id="inicio"><a class="home" href="/" aria-label="Volver al inicio">` +
    `<img class="cat" src="${ctx.url.catAnim}" alt="Gato negro, isologo del club" width="${ctx.cat.width}" height="${ctx.cat.height}"></a>` +
    `<h1 class="vh">${titulo}</h1><div class="cinta eyebrow" aria-hidden="true"><div class="pista"><div>${tramo}</div><div>${tramo}</div></div></div></header>\n`;
}

/* ---------- "¿Te gustaría sumarte?": el formulario paso a paso de la bio ----------
   Mismo código (src/links/anotate.js) y mismos textos de preguntas (links.json → formulario,
   que el build pasa en ctx.formulario), guardando en la misma base vía /api/anotate.php. */
function sumateBlock(b, sitio, ctx) {
  const f = ctx.formulario;
  if (!f || !f.endpoint) return '';
  const cfg = JSON.stringify({
    endpoint: f.endpoint, origen: f.origen || 'dossier',
    textos: { privacidad: f.privacidad || '', preguntas: f.preguntas || {}, ayudas: f.ayudas || {}, botones: f.botones || {}, errores: f.errores || {}, final: f.final || {} },
    foto: f.foto ? ctx.media(f.foto, { lazy: true }) : '',
  }).replace(/</g, '\\u003c');
  const waUrl = `https://wa.me/${sitio.whatsapp}?text=${encodeURIComponent(b.waMensaje || 'Hola Luz, quiero enterarme primero del próximo encuentro del club.')}`;
  const forma = `<div class="encuentro" aria-label="${esc(b.eb || 'Sumate al club')}"><div class="caja" id="anotate">` +
    (b.eb ? `<div class="eyebrow">${esc(b.eb)}</div>` : '') +
    (b.h2 ? `<h2>${esc(b.h2)}</h2>` : '') +
    (b.texto ? `<p class="d">${esc(b.texto)}</p>` : '') +
    (b.cupos ? `<p class="cupos">${esc(b.cupos)}</p>` : '') +
    `<button class="cta" type="button" id="abrir-anotate">${esc(b.boton || 'Quiero enterarme primero')}</button>` +
    `<noscript><a class="cta" href="${esc(waUrl)}" target="_blank" rel="noopener">${esc(b.boton || 'Quiero enterarme primero')}</a></noscript>` +
    `</div><input class="hp" type="text" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">` +
    `<script type="application/json" id="anotate-cfg">${cfg}</script></div>`;
  // Con `lado` la foto queda quieta y enseguida aparece el formulario; en compu, del lado indicado (`derecha`, `izquierda` o `centro`).
  if (b.fondo && b.lado) return `<section class="sumate con-fondo ${ladoDe(b)}" id="sumate">${fotoDeFondo(b, ctx)}` +
    `<button class="con-abrir" type="button">${esc(b.abrir || 'Me quiero sumar')}</button><div class="con-caja"><button class="con-cerrar" type="button" aria-label="Ver la foto" title="Ver la foto">×</button>${forma}</div></section>`;
  // `fondo`: la foto a toda la pantalla; al llegar se mueve como un video y el formulario aparece encima, en el medio.
  // Con `fondoAncho`, `fondo` es la versión parada (celu) y la ancha se usa en pantallas apaisadas. `efecto: "achica"`: la foto se aleja en vez de recorrerse.
  if (b.fondo) return `<section class="sumate con-fondo" id="sumate"><figure class="con-foto-atras video${b.fondoAncho ? ' por-forma' : ''}${b.efecto === 'achica' ? ' achica' : ''}"><span class="alta">${ctx.media(b.fondo, { sizes: b.fondoAncho ? '(max-aspect-ratio:1/2) 60vh, 130vw' : '(max-aspect-ratio:1/1) 180vh, 120vw', lazy: true })}</span>` +
    (b.fondoAncho ? `<span class="ancha">${ctx.media({ ...b.fondoAncho, alt: b.fondoAncho.alt || b.fondo.alt }, { sizes: '(max-aspect-ratio:43/20) 215vh, 100vw', lazy: true })}</span>` : '') + `</figure>` +
    `<button class="con-abrir" type="button">${esc(b.abrir || 'Me quiero sumar')}</button><div class="con-caja"><button class="con-cerrar" type="button" aria-label="Ver la foto" title="Ver la foto">×</button>${forma}</div></section>`;
  // `foto`: todo liso en crema, la foto al costado (arriba en celu).
  return `<section class="sumate rv${b.foto ? ' con-foto' : ''}" id="sumate">` +
    (b.foto ? `<figure class="sum-foto"${b.foto.pos ? ` style="--pos:${esc(b.foto.pos)}"` : ''}>${ctx.media(b.foto, { sizes: '(min-width:860px) 75vw, 100vw', lazy: true })}</figure>` : '') +
    forma + '</section>';
}

const ladoDe = (b) => (b.lado === 'izquierda' ? 'lado-izq' : b.lado === 'centro' ? 'lado-centro' : 'lado-der');
/* La foto quieta detrás de un formulario: `fondo` (celu) y `fondoAncho` (compu). */
function fotoDeFondo(b, ctx) {
  return `<figure class="con-foto-atras${b.fondoAncho ? ' hay-ancha' : ''}${b.efecto === 'achica' ? ' video achica' : ''}"><span class="alta">${ctx.media(b.fondo, { sizes: '170vw', lazy: true })}</span>` +
    (b.fondoAncho ? `<span class="ancha">${ctx.media({ ...b.fondoAncho, alt: b.fondoAncho.alt || b.fondo.alt }, { sizes: '(min-aspect-ratio:2/1) 100vw, 230vh', lazy: true })}</span>` : '') + '</figure>';
}

/* Bloque de contacto (tipo `contacto`, en Alianzas, en negro, entre la marquesina y la foto de la web):
   la pregunta para aliados y un formulario simple de mensaje (nombre, mail o teléfono, mensaje). */
function contactoBlock(c, ctx, b = {}) {
  const z = c.close, m = z.mensaje || {};
  const cfg = JSON.stringify({
    endpoint: '/api/mensaje.php',
    textos: { enviando: m.enviando || '', ok: m.ok || '', error: m.error || '', limite: m.limite || '', errores: m.errores || {} },
  }).replace(/</g, '\\u003c');
  return `<section class="contacto${z.tema === 'crema' || z.tema === 'verde' ? ' ' + z.tema : ''}${b.fondo ? ' con-fondo ' + ladoDe(b) : ''}" id="contacto">` +
    /* `fondo`: la foto se ve tal cual y el formulario aparece encima, en el medio. */
    (b.fondo ? `${fotoDeFondo(b, ctx)}<button class="con-abrir" type="button">${esc(b.boton || 'Escribinos')}</button><div class="con-caja"><button class="con-cerrar" type="button" aria-label="Ver la foto" title="Ver la foto">×</button>` : '') +
    (z.q ? `<p class="cta">${esc(z.q)}</p>` : '') + (z.qs ? `<p class="cta-sub">${esc(z.qs)}</p>` : '') +
    `<form class="mensaje" id="mensaje" novalidate>` +
    `<input name="nombre" autocomplete="name" maxlength="80" placeholder="${esc(m.nombre || 'Tu nombre')}" aria-label="${esc(m.nombre || 'Tu nombre')}">` +
    `<input name="contacto" autocomplete="email" inputmode="email" maxlength="120" placeholder="${esc(m.contacto || 'Mail o teléfono')}" aria-label="${esc(m.contacto || 'Mail o teléfono')}">` +
    `<textarea name="mensaje" rows="4" maxlength="3000" placeholder="${esc(m.texto || 'Tu mensaje')}" aria-label="${esc(m.texto || 'Tu mensaje')}"></textarea>` +
    `<input class="hp" type="text" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">` +
    `<button class="enviar" type="submit">${esc(m.boton || 'Enviar mensaje')}</button>` +
    `<p class="err" aria-live="polite"></p>` +
    (m.privacidad ? `<p class="priv">${esc(m.privacidad)}</p>` : '') +
    `</form>` +
    (b.fondo ? '</div>' : '') +
    `<script type="application/json" id="mensaje-cfg">${cfg}</script></section>\n`;
}

// El paso a Preguntas frecuentes va aparte, en su propio recuadro, al final de Alianzas (Luz, 4/12/2026). `close.faqBoton` cambia el texto.
function bandaFaq(c) {
  const z = c.close;
  return `<div class="faq-banda"><a class="faq-ir" href="${rutaPagina('preguntas-frecuentes')}">${esc(z.faqBoton || 'Ir a preguntas frecuentes')} ${icono('fl', 'fl')}</a></div>\n`;
}

/* Pie fijo de todas las páginas (bordó, como el cierre original): WhatsApp · Instagram · TikTok · Email,
   "Nos vemos entre las flores" y la franja de créditos. En las páginas comunes los links van en una sola
   fila de íconos (en compu, con el nombre al lado); en la última (con el gato animado y el logotipo)
   se ven completos, con usuario y flecha. */
function pie(c, sitio, ctx, { conMarca = false, conCreditos = true } = {}) {
  const z = c.close;
  const ig = sitio.instagram, wa = sitio.whatsapp, tt = sitio.tiktok, mail = sitio.email;
  const waUrl = `https://wa.me/${wa}?text=${encodeURIComponent(z.waMensaje || '')}`;
  const boton = (href, ico, t, s, externo = true) => `<a href="${href}"${externo ? ' target="_blank" rel="noopener"' : ''} aria-label="${esc(t)}: ${esc(s)}" title="${esc(t)}">${icono(ico, 'ico')}<span class="txt"><span class="t">${esc(t)}</span><span class="s">${esc(s)}</span></span>${icono('fl', 'fl')}</a>`;
  // Solo al final del recorrido (última página) va el gato animado con el logotipo, como en el cierre original.
  const marca = conMarca ? `<div class="mark"><img class="cat" src="${ctx.url.catAnim}" alt="Gato negro del club" width="${ctx.cat.width}" height="${ctx.cat.height}" loading="lazy">` +
    `<img class="name" src="${ctx.url.logoCrema}" alt="El jardín de los gatos negros" width="${ctx.logo.width}" height="${ctx.logo.height}" loading="lazy"></div>` : '';
  let h = `<footer class="pie${conMarca ? ' con-marca' : ''}">${marca}` +
    `<div class="contact iconos">` +
    (wa ? boton(esc(waUrl), 'wa', 'WhatsApp', sitio.whatsappVisible || wa) : '') +
    (ig ? boton(`https://www.instagram.com/${esc(ig)}/`, 'ig', 'Instagram', '@' + ig) : '') +
    (tt ? boton(`https://www.tiktok.com/@${esc(tt)}`, 'tt', 'TikTok', '@' + tt) : '') +
    (mail ? boton(`mailto:${esc(mail)}?subject=${encodeURIComponent(z.mailAsunto || 'Vi el dossier de El Jardín de los Gatos Negros')}`, 'carta', 'Email', mail, false) : '') +
    // "Nos vemos entre las flores" va solo en el pie de la última página (Alianzas), para no repetirla en todas.
    `</div>` + (conMarca && z.phrase ? `<p class="trazo phrase">${esc(z.phrase)}</p>` : '') + `</footer>\n`;
  // La firma "Por Luz A. Zapata…" va solo en el inicio y en la última página (pedido de Luz, 30/11/2026).
  if (conCreditos) h += `<div class="credit"><p>${z.name ? '<span class="por">Por </span>' : ''}<b class="who">${esc(z.name)}</b>${z.name && z.role ? '<span> · </span>' : ''}<span class="what">${esc(z.role)}</span></p></div>`;
  return h;
}

/** Cuerpo de una página. `pagina` es null para el inicio. */
export function cuerpoDossier(c, sitio, ctx, pagina = null) {
  const menu = seccionesMenu(c);
  const idDe = anclas(c);
  const actual = pagina ? pagina.slug : null;
  // `cover.telon`: la portada (gato y logotipo) queda fija y, al bajar varias veces, la primera foto sube encima, queda un momento y recién después sigue la página.
  const telon = !pagina && !!(c.cover && c.cover.telon);
  let h = pagina ? cabecera(c, pagina, ctx) : (telon ? '<div class="telon">' : '') + portada(c, ctx);

  let k = 0; // posición dentro de la página (para la primera foto y la carga perezosa)
  // Fotos seguidas (full y duo sin bordes) se agrupan en una galería: en compu quedan en bloques de 3, de borde a borde (Luz, 30/11/2026).
  let gh = '', galN = 0;
  const cierraGaleria = () => { const s = `<div class="galeria r${galN % 3}${galN === 1 ? ' sola' : ''}">${gh}</div>\n`; gh = ''; galN = 0; return s; };
  c.blocks.forEach((b, i) => {
    if ((b.pagina || null) !== actual) return;
    const id = idDe.get(i);
    // Solo las páginas con `galeria: true` en recorrido.paginas (hoy Detalles) agrupan sus fotos en bloques de 3.
    const esFoto = !!(pagina && pagina.galeria) && ((b.type === 'full' && !b.bleed && !b.chico && !b.hero && !b.banner) || b.type === 'duo');
    if (!esFoto && gh) h += cierraGaleria();
    const h0 = h.length;
    if (b.type === 'text') h += textBlock(b, id, ctx);
    else if (b.type === 'manif') h += manifBlock(b, id, c, ctx);
    else if (b.type === 'ciclos') h += ciclosBlock(b, id, ctx);
    else if (b.type === 'frasefoto') h += frasefotoBlock(b, id, ctx);
    else if (b.type === 'faq') h += faqBlock(b, id, sitio, ctx);
    else if (b.type === 'seguir') h += seguirBlock(c, null, ctx);
    else if (b.type === 'sumate') h += sumateBlock(b, sitio, ctx);
    else if (b.type === 'contacto') h += contactoBlock(c, ctx, b);
    else if (b.type === 'palette') h += `<div class="wrap">${PALETTE}</div>`;
    else if (b.type === 'fonts') h += `<div class="wrap">${FONTS}</div>`;
    else if (b.type === 'full' && b.cinta) {
      // `cinta`: marquesina baja y de punta a punta en cualquier pantalla; un tramo de la marquesina que se repite y corre.
      const tramo = ctx.media(b.cinta, { sizes: '340px', lazy: true }).replace(/alt="[^"]*"/, 'alt=""');
      h += `<div class="marqtira" role="img" aria-label="${esc(b.cinta.alt || '')}"><div class="marqtira-pista">${tramo.repeat(20)}</div></div>`;
    } else if (b.type === 'full') {
      const m = b.imgs && b.imgs[0];
      // `chico`: la foto o el video se ven enteros y más chicos, centrados (no de borde a borde).
      // `ya`: la foto está puesta de entrada, sin carga diferida ni fundido: al bajar ya se ve (el cartel de Sobre el club, Luz 4/12/2026).
      // `cortina`: la foto aparece primero, a pantalla, y apenas se baja se va y deja ver lo que sigue (preguntas frecuentes).
      h += `<div class="wrap${b.bleed ? ' bleed' : ''}${b.cortina ? ' cortina' : ''}">${b.cortina ? '<div class="cortina-in">' : ''}<figure class="full${b.flush || b.cortina || b.ya ? '' : ' rv'}${k === 0 || b.flush ? ' first' : ''}${b.chico ? ' chico' : ''}${b.retrato ? ' retrato' : ''}${b.banner ? ' banner' : ''}${b.hero ? ' hero' : ''}${b.fina ? ' fina' : ''}"${b.pos ? ` style="--pos:${esc(b.pos)}"` : ''}>` +
        (b.ancha
          // `ancha`: otra versión de la foto, más apaisada, para pantallas de compu.
          ? `<span class="alta">${ctx.media(m, { sizes: '(min-width:860px) 100vw, 150vh', lazy: true })}</span><span class="ancha">${ctx.media(b.ancha, { sizes: '(min-aspect-ratio:2/1) 100vw, 205vh', lazy: true })}</span>`
          : ctx.media(m, { sizes: b.chico ? '(min-width:760px) 760px, 100vw' : b.bleed ? SIZES.bleed : SIZES.full, lazy: !b.ya && k > 1, prioridad: k === 0 })) + '</figure>' + (b.cortina ? '<button class="cortina-baja" type="button">Ver las preguntas <span aria-hidden="true">↓</span></button></div>' : '') + '</div>';
    } else if (b.type === 'duo') {
      h += `<div class="wrap"><div class="duo ${b.r === 'sq' ? 'sq' : 'tall'} rv">`;
      for (let j = 0; j < 2; j++) {
        const m = (b.imgs || [])[j] || {};
        h += `<div${m.fit === 'contain' ? ' class="cell-c"' : ''}>${ctx.media(m, { sizes: SIZES.duo, lazy: k > 1 })}</div>`;
      }
      h += '</div></div>';
    }
    if (esFoto) { gh += h.slice(h0); h = h.slice(0, h0); galN += b.type === 'duo' ? 2 : 1; }
    h += '\n';
    if (telon && k === 0) h += '</div>';
    k++;
  });
  if (gh) h += cierraGaleria();

  if (h.includes('id="mensaje-cfg"')) h += bandaFaq(c);
  if (pagina) h += seguirBlock(c, pagina, ctx) + '\n';
  const pags = paginasDossier(c);
  const esUltima = pagina ? pags.length && pags[pags.length - 1].slug === pagina.slug : !pags.length;
  h += pie(c, sitio, ctx, { conMarca: !!esUltima, conCreditos: !pagina || !!esUltima });

  // Menú: la página actual se enlaza con ancla al principio (#inicio); las demás, por su ruta.
  const href = (m) => (m.pagina === actual ? `#${m.id}` : rutaPagina(m.pagina));
  const nav = `<button class="menu-btn" id="mb" type="button" aria-label="Ir a una sección" aria-expanded="false" aria-controls="mn"><span></span><span></span><span></span></button>\n` +
    `<nav class="menu" id="mn" hidden aria-label="Secciones">${menu.map((m) => `<a href="${href(m)}">${esc(m.t)}</a>`).join('')}</nav>`;
  return { cuerpo: h, nav };
}

/** Documento completo de una página. `pagina` es null para el inicio. */
export function renderDossier(c, sitio, ctx, pagina = null) {
  const { cuerpo, nav } = cuerpoDossier(c, sitio, ctx, pagina);
  const base = `https://${sitio.dominio}/`;
  const abs = (u) => (u ? new URL(u, base).href : undefined);
  const seoInicio = sitio.seo.dossier;
  const seo = pagina
    ? { titulo: (pagina.seo && pagina.seo.titulo) || `${pagina.nombre} · ${sitio.nombre}`, descripcion: (pagina.seo && pagina.seo.descripcion) || seoInicio.descripcion }
    : seoInicio;
  const canonical = abs(rutaPagina(pagina ? pagina.slug : null));
  const ld = pagina ? {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: seo.titulo,
    url: canonical,
    description: seo.descripcion,
    inLanguage: sitio.lang,
    isPartOf: { '@type': 'WebSite', name: sitio.nombre, url: base },
    about: { '@type': 'Organization', name: sitio.nombre, url: base },
  } : {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: sitio.nombre,
    url: base,
    logo: abs(ctx.url.logoPng),
    description: seo.descripcion,
    sameAs: sitio.instagram ? [`https://www.instagram.com/${sitio.instagram}/`] : undefined,
    areaServed: [
      { '@type': 'Place', name: `${sitio.lugar.localidad}, ${sitio.lugar.provincia}`, address: { '@type': 'PostalAddress', addressLocality: sitio.lugar.localidad, addressRegion: sitio.lugar.provincia, addressCountry: sitio.lugar.pais } },
      { '@type': 'AdministrativeArea', name: 'Sierras Chicas, Córdoba' },
      { '@type': 'AdministrativeArea', name: `${sitio.lugar.provincia}, Argentina` },
    ],
    founder: sitio.autora ? { '@type': 'Person', name: sitio.autora.nombre } : undefined,
  };
  // Libros de los ciclos de esta página: lista de libros para los buscadores (Google puede encontrar la web por el título).
  const librosLd = c.blocks.filter((b) => b.type === 'ciclos' && (b.pagina || null) === (pagina ? pagina.slug : null)).flatMap((b) => (b.ciclos || []).flatMap((z) => (z.libros || []).map((l) => ({ '@type': 'Book', name: l.t, author: { '@type': 'Person', name: l.a }, inLanguage: 'es' }))));
  const ldLibros = librosLd.length ? { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Ciclos de lectura', itemListElement: librosLd.map((item, i) => ({ '@type': 'ListItem', position: i + 1, item })) } : null;
  const preguntas = c.blocks.filter((b) => b.type === 'faq' && (b.pagina || null) === (pagina ? pagina.slug : null)).flatMap((b) => b.items || []);
  const ldFaq = preguntas.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: sitio.lang, mainEntity: preguntas.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) } : null;
  const og = abs(ctx.url.og) || null;
  return `<!DOCTYPE html>
<html lang="${sitio.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(seo.titulo)}</title>
<meta name="description" content="${esc(seo.descripcion)}">
<link rel="canonical" href="${canonical}">
${sitio.googleSiteVerification && !pagina ? `<meta name="google-site-verification" content="${esc(sitio.googleSiteVerification)}">
` : ''}
<meta name="theme-color" content="${sitio.colorTema}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(sitio.nombre)}">
<meta property="og:locale" content="${sitio.locale}">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${esc(seo.titulo)}">
<meta property="og:description" content="${esc(seo.descripcion)}">
${og ? `<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(sitio.nombre)} · Club de lectura · ${esc(sitio.lugar.localidad)}, ${esc(sitio.lugar.provincia)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${og}">` : '<meta name="twitter:card" content="summary">'}
<meta name="twitter:title" content="${esc(seo.titulo)}">
<meta name="twitter:description" content="${esc(seo.descripcion)}">
${ctx.head.iconos}
<link rel="preload" href="${ctx.url.gabarito}" as="font" type="font/woff2" crossorigin>
<style>${ctx.css}</style>
<script>${ctx.scriptInicial}</script>
<script defer src="${ctx.url.js}"></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>${ldLibros ? `
<script type="application/ld+json">${JSON.stringify(ldLibros)}</script>` : ''}${ldFaq ? `
<script type="application/ld+json">${JSON.stringify(ldFaq)}</script>` : ''}
</head>
<body>
<main id="app" data-cat='${JSON.stringify({ intro: ctx.url.catIntro, anim: ctx.url.catAnim })}'${sitio.medicion && sitio.medicion.id ? ` data-med="${esc(sitio.medicion.id)}"` : ''}>
${cuerpo}
</main>
${nav}
<noscript><style>.rv,.rv2{opacity:1;transform:none}.menu-btn{display:none}</style></noscript>
</body>
</html>
`;
}
