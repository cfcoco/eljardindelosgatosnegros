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
    fotos = Array.prototype.filter.call(fotos, function (e) { return !e.closest('.manif'); });
    var textos = app.querySelectorAll('.text > *:not(.steps), .text .steps > li, .seguir .card, .seguir .volver, .contacto .cta, .contacto .cta-sub, .contacto .mensaje, .pie .contact > *, .pie .phrase');
    textos = Array.prototype.filter.call(textos, function (e) { return !e.closest('.manif'); });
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
    textos.forEach(function (e) { (e.closest('.pie') || e.closest('.manif') ? entraPie : entra).observe(e); sale.observe(e); });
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
  function menuOpen(abierto) { mn.hidden = !abierto; mb.setAttribute('aria-expanded', abierto ? 'true' : 'false'); }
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
    mb.addEventListener('click', function (e) { e.stopPropagation(); menuOpen(mn.hidden); });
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

  /* ---------- arranque ---------- */
  reveal();
  vigilarToques();
  iniciarRecuadros();
  iniciarAnotate();
  iniciarMensaje();
  iniciarCiclos();
  iniciarMedicion(app.getAttribute('data-med'));
  ajustarCreditos();
  vigilarVideos();
  logo.escribir();
  vigilarPortada();
})();
