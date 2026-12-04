/* ==========================================================================
   Dossier · comportamiento de la página.
   El HTML ya viene completo desde el build; acá solo están las animaciones,
   el menú de secciones y el control de los videos.
   ========================================================================== */
import { escritorDeLogo } from '../compartido/js/escribir-logo.js';
import { iniciarAnotate } from '../links/anotate.js';
import { iniciarMedicion } from '../compartido/js/medicion.js';

(function () {
  'use strict';

  var doc = document, root = doc.documentElement, app = doc.getElementById('app');
  if (!app) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var CAT = app.getAttribute('data-cat') ? JSON.parse(app.getAttribute('data-cat')) : {};

  /* ---------- aparición de fotos y textos al hacer scroll ----------
     Las fotos (.rv) suben 36 px; los textos (.rv2) 44 px, escalonados cada
     130 ms (200 ms en las listas). Se "rearma" cuando el elemento sale del
     todo de la pantalla, así vuelve a moverse al pasar de nuevo. */
  function reveal() {
    var fotos = app.querySelectorAll('.rv');
    /* La cita con la foto de Luz (.manif) va pegada a la foto de la gata: se ve de entrada, sin animación (si no, a veces tardaba en salir). */
    app.querySelectorAll('.manif .rv').forEach(function (e) { e.classList.add('in'); });
    app.querySelectorAll('.telon .rv').forEach(function (e) { e.classList.add('in'); });
    fotos = Array.prototype.filter.call(fotos, function (e) { return !e.closest('.manif') && !e.closest('.telon'); });
    var textos = app.querySelectorAll('.text > *:not(.steps), .text .steps > li, .seguir .card, .seguir .volver, .contacto .cta, .contacto .cta-sub, .contacto .mensaje, .pie .contact > *, .pie .phrase');
    textos = Array.prototype.filter.call(textos, function (e) { return !e.closest('.con-fondo') && !e.closest('.manif') && !e.classList.contains('escribe') && !e.classList.contains('suben'); });
    if (reduce || !hasIO) {
      fotos.forEach(function (e) { e.classList.add('in'); });
      return;
    }
    textos.forEach(function (e) { e.classList.add('rv2'); });
    var alEntrar = function (es) {
      var k = 0;
      es.forEach(function (e) {
        var el = e.target;
        if (!e.isIntersecting || el.classList.contains('in')) return;
        if (el.classList.contains('rv2')) {
          var d = k++ * (el.tagName === 'LI' ? 200 : 130);
          el.style.transitionDelay = d + 'ms';
          var n = el.querySelector(':scope > .n');
          if (n) n.style.transitionDelay = (d + 350) + 'ms';
        }
        el.classList.add('in');
      });
    };
    var entra = new IntersectionObserver(alEntrar, { rootMargin: '0px 0px -16% 0px' });
    /* La cita con la foto de Luz (.manif) también aparece apenas se ve: va pegada a la foto de la gata y, con el margen del -16 %, tardaba en salir (pedido de Luz, 30/11/2026).
       El pie queda pegado al final de la página: en el celular nunca llegaría a subir hasta el 84 % de la
       pantalla, así que sus elementos aparecen apenas se ven (sin el margen del -16 %). */
    var entraPie = new IntersectionObserver(alEntrar, { rootMargin: '0px' });
    var sale = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var el = e.target;
        if (e.isIntersecting || !el.classList.contains('in')) return;
        el.style.transitionDelay = '0ms';
        var n = el.querySelector(':scope > .n');
        if (n) n.style.transitionDelay = '0ms';
        el.classList.remove('in');
      });
    }, { rootMargin: '0px' });
    fotos.forEach(function (e) { entra.observe(e); sale.observe(e); });
    textos.forEach(function (e) { (e.closest('.pie') || e.closest('.manif') || e.closest('.con-pase') ? entraPie : entra).observe(e); sale.observe(e); });
  }

  /* ---------- logotipo de la portada ----------
     Se escribe letra por letra; el gato pasa al loop a los 9,665 s, justo
     después del parpadeo lento con el que termina la intro. */
  var logo = escritorDeLogo({
    svg: app.querySelector('.cover svg.name'),
    cat: app.querySelector('.cover .mark .cat'),
    catAnim: app.querySelector('.cover .mark .cat-anim'),
    intro: CAT.intro, anim: CAT.anim,
    retraso: 380,
    cambioGato: { fijo: 9665 },
    reduce: reduce,
  });
  /* Se vuelve a escribir cuando la portada sale de la pantalla y vuelve a entrar. */
  function vigilarPortada() {
    var cv = app.querySelector('.cover');
    if (!cv || !hasIO) return;
    var visto = true;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) visto = false;
        else if (!visto) { visto = true; logo.escribir(); }
      });
    }, { threshold: 0 }).observe(cv);
  }

  /* ---------- los videos solo corren cuando están en pantalla ---------- */
  function vigilarVideos() {
    var videos = app.querySelectorAll('video');
    var play = function (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    if (!hasIO) { videos.forEach(play); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) play(e.target); else e.target.pause(); });
    }, { rootMargin: '200px 0px' });
    videos.forEach(function (v) { io.observe(v); });
  }

  /* ---------- menú de secciones (tres puntitos) ---------- */
  var mb = doc.getElementById('mb'), mn = doc.getElementById('mn');
  /* `con-barra`: con la barra horizontal abierta, la página baja para no tapar el isologo */
  function menuOpen(abierto) { mn.hidden = !abierto; mb.setAttribute('aria-expanded', abierto ? 'true' : 'false'); root.classList.toggle('con-barra', abierto); }
  function irA(el, esInicio) {
    var go = function () {
      var y = el.getBoundingClientRect().top + window.scrollY - (esInicio ? 0 : 8);
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (_) { window.scrollTo(0, y); }
    };
    go();
    // Si la página se corre mientras llega (fotos que terminan de cargar), se vuelve a apuntar.
    [900, 1800].forEach(function (t) {
      setTimeout(function () {
        var alFinal = window.innerHeight + window.scrollY >= root.scrollHeight - 2;
        if (Math.abs(el.getBoundingClientRect().top - 8) > 40 && !alFinal) go();
      }, t);
    });
  }
  if (mb && mn) {
    var conMouse = !!(window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches), cierre = null;
    mb.addEventListener('click', function (e) { e.stopPropagation(); clearTimeout(cierre); menuOpen(conMouse && e.detail ? true : mn.hidden); });
    /* en compu se abre con solo acercar el mouse y se cierra un momento después de alejarlo */
    if (conMouse) [mb, mn].forEach(function (el) {
      el.addEventListener('mouseenter', function () { clearTimeout(cierre); menuOpen(true); });
      el.addEventListener('mouseleave', function () { clearTimeout(cierre); cierre = setTimeout(function () { menuOpen(false); }, 350); });
    });
    mn.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var el = doc.getElementById(a.getAttribute('href').slice(1));
      if (!el) return;
      e.preventDefault();
      menuOpen(false);
      irA(el, el.classList.contains('cover'));
    });
    doc.addEventListener('click', function (e) { if (!mn.hidden && !e.target.closest('#mn')) menuOpen(false); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') menuOpen(false); });
  }

  /* ---------- recuadros y botones: se corren a la derecha mientras se tocan ----------
     En el celular no hay hover, así que la clase .tocada reproduce el gesto (igual que en la bio). */
  /* ---------- botones que se corren apenas al tocarlos ----------
     Todo lo que se toca (recuadros, botones, íconos, preguntas, ciclos, menú, "volver") se corre unos píxeles a la derecha
     mientras el dedo está apoyado, como en la página de links. Un solo oyente para todo, así también vale
     para los botones que arma el formulario después. Las preguntas y los ciclos mueven todo el recuadro. */
  function vigilarToques() {
    var TOCABLES = '.card, .contact a, .btn, .encuentro .cta, .encuentro button, .contacto .enviar, .contacto .faq-link, .menu-btn, .menu a, .seguir .volver, .top .home, .faq summary, .cic .cabeza, .cookies button, .pie .contact a';
    var activo = null;
    function soltar() {
      var el = activo; activo = null;
      if (el) setTimeout(function () { el.classList.remove('tocada'); }, 180);
    }
    doc.addEventListener('pointerdown', function (e) {
      var t = e.target.closest && e.target.closest(TOCABLES);
      if (!t) return;
      if (t.matches('.faq summary')) t = t.parentNode;
      else if (t.matches('.cic .cabeza')) t = t.closest('.ciclo');
      if (!t) return;
      if (activo && activo !== t) soltar();
      activo = t; t.classList.add('tocada');
    }, { passive: true });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { doc.addEventListener(n, soltar, { passive: true }); });
  }

  /* ---------- formulario de mensaje del cierre (Alianzas) ----------
     Manda nombre, mail o teléfono y mensaje a /api/mensaje.php y muestra el agradecimiento. */
  function iniciarMensaje() {
    var f = doc.getElementById('mensaje'), cfgEl = doc.getElementById('mensaje-cfg');
    if (!f || !cfgEl) return;
    var cfg; try { cfg = JSON.parse(cfgEl.textContent); } catch (_) { return; }
    var T = cfg.textos || {}, E = T.errores || {}, t0 = Date.now(), enviando = false;
    var err = f.querySelector('.err'), btn = f.querySelector('.enviar');
    var fallo = function (msg, campo) { err.textContent = msg || ''; if (campo) campo.focus({ preventScroll: true }); };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (enviando) return;
      var nombre = f.nombre.value.trim(), contacto = f.contacto.value.trim(), mensaje = f.mensaje.value.trim();
      if (!nombre) return fallo(E.nombre || 'Contanos tu nombre.', f.nombre);
      var esMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contacto), dig = contacto.replace(/\D+/g, '');
      if (!contacto || (!esMail && (dig.length < 8 || dig.length > 15))) return fallo(E.contacto || 'Dejanos un mail o un teléfono.', f.contacto);
      if (mensaje.length < 5) return fallo(E.mensaje || 'Contanos un poco más.', f.mensaje);
      enviando = true; btn.disabled = true; err.textContent = '';
      var etiqueta = btn.textContent; btn.textContent = T.enviando || 'Un momento…';
      var listo = function () { enviando = false; if (doc.body.contains(btn)) { btn.disabled = false; btn.textContent = etiqueta; } };
      fetch(cfg.endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: nombre, contacto: contacto, mensaje: mensaje, origen: 'dossier', web: f.web ? f.web.value : '', t: Date.now() - t0 }),
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok && j && j.ok) { f.innerHTML = '<p class="gracias">' + esc(T.ok || '¡Gracias! Te respondemos a la brevedad.') + '</p>'; return; }
          fallo(j && j.error === 'limite' ? (T.limite || T.error) : (T.error || 'No pudimos enviar el mensaje.'));
          listo();
        });
      }).catch(function () { fallo(T.error || 'No pudimos enviar el mensaje.'); listo(); });
    });
  }

  /* ---------- créditos en dos líneas completas ----------
     "Por Luz A. Zapata · comunicadora social…" va justificado; se achica la letra (de 15 a 11 px)
     hasta que entre en dos renglones, y se vuelve a calcular si cambia el ancho. */
  function ajustarCreditos() {
    var p = doc.querySelector('.credit p');
    if (!p) return;
    var fs = 15;
    p.style.fontSize = fs + 'px';
    var lh = parseFloat(getComputedStyle(p).lineHeight) || fs * 1.5;
    while (p.offsetHeight > lh * 2 + 3 && fs > 11) { fs -= 0.5; p.style.fontSize = fs + 'px'; lh = parseFloat(getComputedStyle(p).lineHeight) || fs * 1.5; }
  }
  addEventListener('resize', ajustarCreditos);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(ajustarCreditos);

  /* ---------- Ciclos de lectura ----------
     Un recuadro abierto a la vez. Dentro, las tapas pasan solas cada 4,2 s (solo con el recuadro abierto y a la vista),
     al tocar el borde derecho aparece la siguiente y al tocar el izquierdo la anterior; también se desliza el dedo.
     Mientras se mantiene apretado, el pase automático se frena. Con "reducir movimiento" no pasan solas. */
  function iniciarCiclos() {
    var sec = app.querySelector('.cic');
    if (!sec) return;
    var lista = [].slice.call(sec.querySelectorAll('.ciclo'));
    var DUR = 4200, abierto = -1, retenido = false, ultimo = 0;
    var est = lista.map(function (el) {
      return { el: el, si: 0, prog: 0, vis: false, slides: [].slice.call(el.querySelectorAll('.slide')), dash: [].slice.call(el.querySelectorAll('.puntos i')), btn: el.querySelector('.cabeza'), marco: el.querySelector('.marco') };
    });
    function pinta(e) {
      for (var k = 0; k < e.slides.length; k++) {
        e.slides[k].classList.toggle('on', k === e.si);
        if (e.dash[k]) { e.dash[k].classList.toggle('on', k === e.si); e.dash[k].classList.toggle('hecho', k < e.si); e.dash[k].firstChild.style.width = (k === e.si ? Math.min(100, e.prog * 100) : 0) + '%'; }
      }
    }
    function ir(e, d) { var n = e.slides.length; e.si = (e.si + d + n) % n; e.prog = 0; pinta(e); }
    function abrir(i) {
      abierto = abierto === i ? -1 : i;
      est.forEach(function (e, k) { var on = k === abierto; e.el.classList.toggle('abierto', on); e.btn.setAttribute('aria-expanded', on ? 'true' : 'false'); });
      if (abierto > -1) { est[abierto].prog = 0; pinta(est[abierto]); }
    }
    est.forEach(function (e, i) {
      pinta(e);
      e.btn.addEventListener('click', function () { abrir(i); });
      var t0 = 0, x0 = 0;
      [].forEach.call(e.marco.querySelectorAll('.zona'), function (z) {
        z.addEventListener('pointerdown', function (ev) { t0 = Date.now(); x0 = ev.clientX; retenido = true; });
        z.addEventListener('pointerup', function (ev) { retenido = false; var dx = ev.clientX - x0; if (Math.abs(dx) > 40) ir(e, dx < 0 ? 1 : -1); else if (Date.now() - t0 < 280) ir(e, +z.getAttribute('data-d')); });
        z.addEventListener('pointerleave', function () { retenido = false; });
        z.addEventListener('pointercancel', function () { retenido = false; });
      });
      [].forEach.call(e.el.querySelectorAll('button.sr'), function (b) { b.addEventListener('click', function () { ir(e, +b.getAttribute('data-d')); }); });
      if (hasIO) new IntersectionObserver(function (es) { es.forEach(function (x) { e.vis = x.isIntersecting; }); }, { threshold: 0.4 }).observe(e.marco); else e.vis = true;
    });
    doc.addEventListener('keydown', function (ev) { if (abierto < 0) return; if (ev.key === 'ArrowRight') ir(est[abierto], 1); if (ev.key === 'ArrowLeft') ir(est[abierto], -1); });
    function paso(t) {
      if (!ultimo) ultimo = t;
      var dt = t - ultimo; ultimo = t;
      if (!reduce && abierto > -1 && !retenido && !doc.hidden) {
        var e = est[abierto];
        if (e.vis) { e.prog += dt / DUR; if (e.prog >= 1) ir(e, 1); else pinta(e); }
      }
      requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
  }

  /* ---------- recuadros que se ponen blancos al tocarlos (bloque verde de Sobre el club) ---------- */
  function iniciarRecuadros() {
    app.querySelectorAll('.tverde .steps li').forEach(function (li) {
      li.setAttribute('tabindex', '0');
      var alternar = function () { li.classList.toggle('blanco'); };
      li.addEventListener('click', alternar);
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); } });
    });
  }

  /* ---------- tarjetas que giran (bloque text con fotos: "bento") ---------- */
  function iniciarGiros() {
    app.querySelectorAll('.f-bento .giro').forEach(function (g) {
      var li = g.parentNode;
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-pressed', 'false');
      var alternar = function () { g.setAttribute('aria-pressed', li.classList.toggle('dado') ? 'true' : 'false'); };
      g.addEventListener('click', alternar);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); } });
    });
  }

  /* ---------- inicio: la portada queda fija (unos segundos para el gato) y, apenas se baja, la foto sube de una sola vez, como una transición ---------- */
  function iniciarTelon() {
    var telon = app.querySelector('.telon');
    if (!telon || reduce) return;
    var desde = Date.now() + 2200, espera = null;
    var ver = function () {
      var quiere = (window.pageYOffset || 0) > 20;
      if (quiere && Date.now() < desde) { if (!espera) espera = setTimeout(function () { espera = null; ver(); }, desde - Date.now() + 20); return; }
      telon.classList.toggle('sube', quiere);
    };
    window.addEventListener('scroll', ver, { passive: true });
    ver();
  }

  /* ---------- bienvenida: el afiche a toda la pantalla, oscurecido; apenas se baja pasa directo a media pantalla, en color ---------- */
  function iniciarEncoge() {
    var sec = app.querySelector('.encoge');
    if (!sec || reduce) return;
    var escena = sec.querySelector('.enc-escena'), foto = sec.querySelector('.enc-foto'), texto = sec.querySelector('.text');
    var chica = false, relojes = [];
    var medidas = function () {
      var W = escena.clientWidth, H = escena.clientHeight, movil = W < 860;
      /* termina pegada a los bordes: abajo en celu, a la derecha en compu */
      var x = chica && !movil ? W * 0.5 : 0, y = chica && movil ? texto.offsetHeight : 0;
      foto.style.left = x + 'px'; foto.style.top = y + 'px';
      foto.style.width = (W - x) + 'px'; foto.style.height = (H - y) + 'px';
    };
    var cambiar = function (a) {
      chica = a;
      relojes.forEach(clearTimeout);
      sec.classList.toggle('chica', a);
      texto.classList.add('cambia');
      medidas();
      relojes = [
        setTimeout(function () { sec.classList.toggle('clara', a); }, a ? 260 : 380),
        setTimeout(function () { texto.classList.remove('cambia'); }, a ? 520 : 440)
      ];
    };
    var ver = function () {
      var r = sec.getBoundingClientRect(), alto = escena.clientHeight;
      if (!chica && -r.top > alto * 0.04) cambiar(true);
      else if (chica && -r.top < alto * 0.01) cambiar(false);
    };
    window.addEventListener('scroll', ver, { passive: true });
    window.addEventListener('resize', function () { medidas(); ver(); });
    medidas(); ver();
  }

  /* ---------- frase que, al bajar, deja su lugar a la foto ---------- */
  function iniciarFrase() {
    var sec = app.querySelector('.ff');
    if (!sec) return;
    var escena = sec.querySelector('.ff-escena'), foto = sec.querySelector('.ff-foto');
    if (reduce || !hasIO || !foto) { sec.classList.add('ver'); return; }
    var desde = 0, espera = null;
    new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        if (x.intersectionRatio >= 0.4 && !sec.classList.contains('ver')) { sec.classList.add('ver'); desde = Date.now(); ver(); }
        else if (!x.isIntersecting) { sec.classList.remove('ver', 'foto'); }
      });
    }, { threshold: [0, 0.4] }).observe(escena);
    function ver() {
      var fija = parseFloat(getComputedStyle(escena).top) || 0;
      var recorrido = Math.max(1, sec.offsetHeight - escena.offsetHeight), t = (fija - sec.getBoundingClientRect().top) / recorrido;
      if (t > 0.3) {
        /* la frase se queda un momento aunque se baje de golpe */
        var falta = desde + 1400 - Date.now();
        if (falta > 0) { if (!espera) espera = setTimeout(function () { espera = null; ver(); }, falta + 20); return; }
        sec.classList.add('foto');
      } else if (t < 0.18) sec.classList.remove('foto');
    }
    window.addEventListener('scroll', ver, { passive: true });
  }

  /* ---------- títulos que suben palabra por palabra y botones cuyo texto rota al pasar el mouse ---------- */
  function iniciarTitulos() {
    if (reduce || !hasIO) return;
    var lista = [].slice.call(app.querySelectorAll('.text .big-phrase, .text h2, .cic-cab h2, .faq h2, .contacto .cta, .seguir .card .trazo, .sumate .encuentro h2'));
    lista = lista.filter(function (e) { return !e.classList.contains('escribe') && !e.classList.contains('suben') && !e.closest('.escribe') && !e.closest('.encoge') && !e.closest('.con-fondo'); });
    var partir = function (el) {
      var n = 0;
      [].slice.call(el.childNodes).forEach(function recorrer(nodo) {
        if (nodo.nodeType === 1) { if (nodo.tagName !== 'BR' && nodo.tagName !== 'IMG' && nodo.tagName !== 'svg') [].slice.call(nodo.childNodes).forEach(recorrer); return; }
        if (nodo.nodeType !== 3 || !nodo.textContent.trim()) return;
        var trozos = doc.createDocumentFragment();
        nodo.textContent.split(/(\s+)/).forEach(function (p) {
          if (!p) return;
          if (!p.trim()) { trozos.appendChild(doc.createTextNode(p)); return; }
          var caja = doc.createElement('span'), dentro = doc.createElement('span');
          caja.className = 'pb'; dentro.textContent = p; dentro.style.setProperty('--i', n++);
          caja.appendChild(dentro); trozos.appendChild(caja);
        });
        nodo.parentNode.replaceChild(trozos, nodo);
      });
      return n;
    };
    var ver = new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        if (x.isIntersecting) x.target.classList.add('sale-ya');
        else x.target.classList.remove('sale-ya');
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    lista.forEach(function (el) { if (partir(el)) { el.classList.add('por-palabras'); ver.observe(el); } });
  }
  function iniciarRolido() {
    [].forEach.call(doc.querySelectorAll('.btn, .menu a'), function (b) {
      var nodo = [].filter.call(b.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); })[0];
      if (!nodo) return;
      var caja = doc.createElement('span'), dentro = doc.createElement('span');
      caja.className = 'rola'; dentro.textContent = nodo.textContent.trim(); dentro.setAttribute('data-t', dentro.textContent);
      caja.appendChild(dentro); b.replaceChild(caja, nodo);
    });
  }

  /* ---------- la cabecita del mouse pestañea, con el mismo ritmo que el isologo ---------- */
  function iniciarPestaneo() {
    if (reduce || !window.matchMedia || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    var raiz = doc.documentElement, tiempos = [2000, 2300, 700, 1600], n = 0;
    (function seguir() {
      setTimeout(function () {
        raiz.classList.add('pestanea');
        setTimeout(function () { raiz.classList.remove('pestanea'); seguir(); }, 170);
      }, tiempos[n++ % tiempos.length]);
    })();
  }

  /* ---------- Alianzas: las propuestas pasan de a una (solas mientras se ven, tocando o deslizando) ---------- */
  function iniciarPase() {
    [].forEach.call(app.querySelectorAll('.pase'), function (caja) {
      var items = caja.querySelectorAll('.pase-lista li'), rayas = caja.querySelectorAll('.pase-rayas button'), escena = caja.querySelector('.pase-escena');
      var i = 0, reloj = null, aLaVista = false, encima = false, x0 = null;
      var programar = function () {
        clearTimeout(reloj);
        var corre = aLaVista && !encima && !reduce;
        caja.classList.remove('corre');
        if (!corre) return;
        void caja.offsetWidth;
        caja.classList.add('corre');
        reloj = setTimeout(function () { ir(i + 1, 1); }, 6000);
      };
      var ir = function (n, lado) {
        var sig = (n + items.length) % items.length;
        if (sig !== i) {
          var antes = items[i], nuevo = items[sig];
          nuevo.style.transition = 'none';
          nuevo.style.transform = 'translateX(' + (70 * lado) + 'px)';
          void nuevo.offsetWidth;
          nuevo.style.transition = nuevo.style.transform = '';
          nuevo.classList.add('on');
          antes.classList.remove('on');
          antes.style.transform = 'translateX(' + (-70 * lado) + 'px)';
          rayas[i].classList.remove('on');
          rayas[sig].classList.add('on');
          i = sig;
        }
        programar();
      };
      [].forEach.call(rayas, function (b, k) { b.addEventListener('click', function () { ir(k, k < i ? -1 : 1); }); });
      escena.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
      escena.addEventListener('pointercancel', function () { x0 = null; });
      escena.addEventListener('pointerup', function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0, r = escena.getBoundingClientRect(), lado;
        x0 = null;
        if (Math.abs(dx) > 36) lado = dx < 0 ? 1 : -1;
        else lado = e.clientX - r.left < r.width * 0.28 ? -1 : 1;
        ir(i + lado, lado);
      });
      if (window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) {
        escena.addEventListener('mouseenter', function () { encima = true; programar(); });
        escena.addEventListener('mouseleave', function () { encima = false; programar(); });
      }
      if (!hasIO) return;
      new IntersectionObserver(function (es) { aLaVista = es[0].isIntersecting && es[0].intersectionRatio >= 0.5; programar(); }, { threshold: [0, 0.5, 1] }).observe(escena);
    });
  }

  /* ---------- Alianzas: primero la foto tal cual; después el formulario aparece encima, en el medio ---------- */
  function iniciarFormaFoto() {
    var s = app.querySelector('.contacto.con-fondo');
    if (!s) return;
    var reloj = null, cerrado = false;
    var parar = function () { clearTimeout(reloj); reloj = null; };
    var abrir = function () { parar(); cerrado = false; s.classList.add('abre'); };
    var ocupado = function () {
      return [].some.call(s.querySelectorAll('.mensaje input:not(.hp), .mensaje textarea'), function (c) { return c.value || c === doc.activeElement; });
    };
    s.querySelector('.con-abrir').addEventListener('click', abrir);
    s.querySelector('.con-foto-atras').addEventListener('click', abrir);
    s.querySelector('.con-cerrar').addEventListener('click', function () { parar(); cerrado = true; s.classList.remove('abre'); });
    if (reduce || !hasIO) { abrir(); return; }
    var pasos = [];
    for (var n = 0; n <= 20; n++) pasos.push(n / 20);
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      if (!e.isIntersecting) { parar(); cerrado = false; if (!ocupado()) s.classList.remove('abre'); return; }
      if (s.classList.contains('abre') || cerrado) return;
      if (e.intersectionRect.height / Math.min(e.boundingClientRect.height, window.innerHeight || 1) >= 0.8) { if (!reloj) reloj = setTimeout(abrir, 1700); }
      else parar();
    }, { threshold: pasos }).observe(s);
  }

  /* ---------- foto del costado que gira y muestra otra (manifiesto de Sobre el club) ---------- */
  function iniciarVolteo() {
    app.querySelectorAll('.side.volteo').forEach(function (f) {
      f.setAttribute('tabindex', '0');
      f.setAttribute('role', 'button');
      f.setAttribute('aria-label', 'Dar vuelta la foto');
      f.setAttribute('aria-pressed', 'false');
      var alternar = function () { f.setAttribute('aria-pressed', f.classList.toggle('dado') ? 'true' : 'false'); };
      f.addEventListener('click', alternar);
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); } });
    });
  }

  /* ---------- aire: títulos y bloques que se van desvaneciendo al salir de la pantalla y vuelven a aparecer, atados a la ruedita o al dedo ---------- */
  function iniciarAire() {
    if (reduce) return;
    var lista = [].slice.call(app.querySelectorAll('.text .big-phrase, .text .lead, .text > .eyebrow, .text > p:not(.note), .manif blockquote, .cic-cab, .faq h2, .f-bento li, .contacto .cta, .contacto .cta-sub'));
    lista = lista.filter(function (e) { return !e.classList.contains('escribe') && !e.closest('.escribe') && !e.closest('.encoge') && !e.closest('.con-pase') && !e.closest('.con-fondo'); });
    if (!lista.length) return;
    lista.forEach(function (e) { e.classList.add('aire'); });
    var vistos = lista.map(function () { return null; });
    var andando = false;
    var paso = function () {
      var alto = window.innerHeight || 1, y = window.pageYOffset || 0;
      var alFinal = y + alto >= document.documentElement.scrollHeight - 4;
      var sigue = false;
      var medidas = lista.map(function (e) { var r = e.getBoundingClientRect(); return { arriba: r.top, abajo: r.bottom }; });
      lista.forEach(function (e, i) {
        var m = medidas[i];
        /* entra desde abajo y se va por arriba; en el medio de la pantalla está entero */
        var entra = Math.max(0, Math.min(1, (alto * 0.99 - m.arriba) / (alto * 0.22)));
        var sale = Math.max(0, Math.min(1, (m.abajo - alto * 0.02) / (alto * 0.24)));
        if (alFinal) entra = 1;
        if (y < 4) sale = 1;
        var meta = entra - (1 - sale);
        if (meta < 0) meta = 0;
        var v = vistos[i] === null ? meta : vistos[i] + (meta - vistos[i]) * 0.12;
        if (Math.abs(meta - v) < 0.002) v = meta; else sigue = true;
        vistos[i] = v;
        e.style.setProperty('--vis', v.toFixed(3));
        e.style.setProperty('--lado', sale < entra ? '-1' : '1');
      });
      if (sigue) requestAnimationFrame(paso); else andando = false;
    };
    var pedir = function () { if (!andando) { andando = true; requestAnimationFrame(paso); } };
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    pedir();
  }

  /* ---------- bienvenida en cadena: la frase se escribe, después sube el título y recién entonces aparece la foto ---------- */
  function iniciarEscritura() {
    var frases = app.querySelectorAll('.escribe');
    var todo = app.querySelectorAll('.descubre');
    var marcar = function (lista, clase) { [].forEach.call(lista, function (e) { e.classList.add(clase); }); };
    if (reduce || !hasIO) { marcar(frases, 'va'); marcar(todo, 'va'); [].forEach.call(frases, function (e) { var s = e.closest('section'); if (s) s.classList.add('va'); }); return; }
    var verFoto = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('va'); verFoto.unobserve(x.target); } });
    }, { threshold: 0.2 });
    var escribir = new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        var frase = x.target, sec = frase.closest('section');
        if (x.intersectionRatio >= 0.5 && !frase.classList.contains('va')) {
          frase.classList.add('va'); sec.classList.add('va');
          [].forEach.call(sec.querySelectorAll('.descubre'), function (f) {
            setTimeout(function () { verFoto.observe(f); }, 1000 * parseFloat(f.getAttribute('data-espera') || 0));
          });
        } else if (!x.isIntersecting) { frase.classList.remove('va'); sec.classList.remove('va'); }
      });
    }, { threshold: [0, 0.5], rootMargin: '0px 0px -12% 0px' });
    [].forEach.call(frases, function (e) { escribir.observe(e); });
  }

  /* ---------- arranque ---------- */
  reveal();
  vigilarToques();
  iniciarRecuadros();
  iniciarAnotate();
  iniciarMensaje();
  iniciarCiclos();
  iniciarGiros();
  iniciarEncoge();
  iniciarFrase();
  iniciarTitulos();
  iniciarRolido();
  iniciarPestaneo();
  iniciarPase();
  iniciarFormaFoto();
  iniciarEscritura();
  iniciarAire();
  iniciarVolteo();
  iniciarTelon();
  iniciarMedicion(app.getAttribute('data-med'));
  ajustarCreditos();
  vigilarVideos();
  logo.escribir();
  vigilarPortada();
})();
