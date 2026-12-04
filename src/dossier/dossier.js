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
    textos = Array.prototype.filter.call(textos, function (e) { return !e.closest('.con-fondo') && !e.closest('.manif') && !e.classList.contains('escribe') && !e.classList.contains('suben') && !e.classList.contains('faq-lista'); });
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
    /* los stickers de a uno se manejan solos */
    var videos = [].filter.call(app.querySelectorAll('video'), function (v) { return !v.closest('.peg'); });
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
    var TOCABLES = '.card, .contact a, .btn, .encuentro .cta, .encuentro button, .contacto .enviar, .faq-ir, .menu-btn, .menu a, .seguir .volver, .top .home, .faq summary, .cic .cabeza, .cookies button, .pie .contact a';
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
    var desde = Date.now() + 1200, espera = null, subio = 0;
    var ver = function () {
      var quiere = (window.pageYOffset || 0) > 20;
      if (quiere && Date.now() < desde) { if (!espera) espera = setTimeout(function () { espera = null; ver(); }, desde - Date.now() + 20); return; }
      if (quiere !== telon.classList.contains('sube')) subio = quiere ? Date.now() : 0;
      telon.classList.toggle('sube', quiere);
    };
    window.addEventListener('scroll', ver, { passive: true });
    ver();
    /* la foto se pide de entrada, para que al subir ya esté dibujada */
    var img = telon.querySelector('.wrap img');
    if (img && img.decode) img.decode().catch(function () {});
    /* recién se puede seguir cuando la foto terminó de subir y se la pudo mirar */
    ruedaPorPantallas(telon, function () { return subio > 0 && Date.now() - subio > 850; });
  }

  /* Con la ruedita (o el panel de la notebook) cada movimiento pasa una pantalla entera: portada, foto completa
     y bienvenida; nunca queda la foto cortada a la mitad ni se saltea si se gira dos veces seguidas (Luz, 4/12/2026).
     Con el dedo se baja como siempre. */
  function ruedaPorPantallas(telon, fotoVista) {
    if (!window.matchMedia || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    var andando = false, tragando = false, ultima = 0;
    var deslizar = function (a, z, ms) {
      var t0 = null; andando = true;
      var raiz = doc.documentElement; raiz.style.scrollBehavior = 'auto';
      var paso = function (t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        window.scrollTo(0, a + (z - a) * e);
        if (k < 1) requestAnimationFrame(paso); else { andando = false; raiz.style.scrollBehavior = ''; }
      };
      requestAnimationFrame(paso);
    };
    /* salto sin recorrido (portada y foto están en el mismo lugar: lo que se ve moverse es la foto) */
    var saltar = function (a, z) { deslizar(a, z, 60); andando = true; setTimeout(function () { andando = false; }, 650); };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      var ahora = Date.now(), sigue = ahora - ultima < 220;
      ultima = ahora;
      if (!sigue && !andando) tragando = false;
      var y = window.pageYOffset || 0, fin = telon.offsetTop + telon.offsetHeight, medio = Math.round((telon.offsetHeight - window.innerHeight) / 2);
      var abajo = e.deltaY > 0;
      if (candado.activo()) { tragando = true; e.preventDefault(); return; }
      if (!andando && !tragando && (y > fin + 4 || (abajo && y >= fin - 4) || (!abajo && y <= 0))) return;
      e.preventDefault();
      if (andando || tragando) return;
      if (abajo) {
        if (y < medio - 4) { tragando = true; saltar(y, medio); }
        else if (fotoVista()) { tragando = true; deslizar(y, fin, 750); }
      } else {
        tragando = true;
        if (y > medio + 4) deslizar(y, medio, 750); else saltar(y, 0);
      }
    }, { passive: false });
  }

  /* ---------- pantalla quieta mientras dura una transición: no se puede seguir bajando hasta que termine ---------- */
  var candado = (function () {
    var puesto = false, red = null, luego = null, rueda = 0, raiz = doc.documentElement;
    var frenar = function (e) { if (e.type === 'wheel') rueda = Date.now(); if (puesto && e.cancelable) e.preventDefault(); };
    window.addEventListener('wheel', frenar, { passive: false });
    window.addEventListener('touchmove', frenar, { passive: false });
    doc.addEventListener('keydown', function (e) {
      if (!puesto || ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'End', 'Home'].indexOf(e.key) < 0) return;
      if (e.target.closest && e.target.closest('a,button,input,textarea,select,summary')) return;
      e.preventDefault();
    });
    var sacar = function () {
      puesto = false; clearTimeout(red); clearTimeout(luego);
      /* si el envión sigue, se espera a que termine (como mucho un segundo) para que no pase de largo */
      var tope = Date.now() + 1000;
      (function esperar() {
        if (Date.now() - rueda < 180 && Date.now() < tope) { luego = setTimeout(esperar, 60); return; }
        raiz.style.overflow = '';
      })();
    };
    return {
      poner: function (y) {
        puesto = true; clearTimeout(luego);
        var antes = raiz.style.scrollBehavior;
        /* esto corta el envión que traiga el dedo o el panel de la notebook */
        raiz.style.overflow = 'hidden';
        if (y !== null && y !== undefined) { raiz.style.scrollBehavior = 'auto'; window.scrollTo(0, y); raiz.style.scrollBehavior = antes; }
        clearTimeout(red); red = setTimeout(sacar, 7000);
      },
      sacar: sacar,
      activo: function () { return puesto; },
    };
  })();

  /* ---------- bienvenida: el afiche a toda la pantalla, oscurecido. Al llegar se escribe la frase, sube el saludo y la foto
     se acomoda a un costado, todo seguido; recién cuando termina se puede seguir bajando (Luz, 4/12/2026) ---------- */
  function iniciarEncoge() {
    var sec = app.querySelector('.encoge');
    if (!sec || reduce) return;
    var escena = sec.querySelector('.enc-escena'), foto = sec.querySelector('.enc-foto'), texto = sec.querySelector('.text');
    var frase = sec.querySelector('.escribe');
    var chica = false, corre = false, relojes = [], desde = 0;
    var soltarRelojes = function () { relojes.forEach(clearTimeout); relojes = []; };
    var medidas = function () {
      var W = escena.clientWidth, H = escena.clientHeight, movil = W < 860;
      /* termina pegada a los bordes: abajo en celu, a la derecha en compu */
      var x = chica && !movil ? W * 0.5 : 0, y = chica && movil ? texto.offsetHeight : 0;
      foto.style.left = x + 'px'; foto.style.top = y + 'px';
      foto.style.width = (W - x) + 'px'; foto.style.height = (H - y) + 'px';
    };
    var achicar = function () {
      if (chica) return;
      soltarRelojes();
      chica = true;
      sec.classList.add('chica');
      texto.classList.add('cambia');
      medidas();
      relojes = [
        setTimeout(function () { sec.classList.add('clara'); }, 180),
        setTimeout(function () { texto.classList.remove('cambia'); }, 360),
        setTimeout(function () { corre = false; candado.sacar(); }, 700)
      ];
    };
    /* ya terminada, sin movimiento (se llegó desde más abajo) */
    var puesta = function () {
      soltarRelojes(); corre = false; chica = true;
      sec.classList.add('sin-paso', 'chica', 'clara', 'va');
      if (frase) frase.classList.add('va');
      texto.classList.remove('cambia'); medidas();
      setTimeout(function () { sec.classList.remove('sin-paso'); }, 80);
    };
    var grande = function () {
      soltarRelojes(); if (corre) candado.sacar(); corre = false; chica = false;
      sec.classList.add('sin-paso'); sec.classList.remove('chica', 'clara'); texto.classList.remove('cambia'); medidas();
      setTimeout(function () { sec.classList.remove('sin-paso'); }, 80);
    };
    /* cuánto tarda en escribirse la frase y subir el saludo (lo dicen los retrasos de cada palabra) */
    var duraEscritura = function () {
      var fin = 0;
      [].forEach.call(sec.querySelectorAll('.pal, .sube'), function (p) {
        fin = Math.max(fin, (parseFloat(p.style.getPropertyValue('--d')) || 0) + (parseFloat(p.style.getPropertyValue('--t')) || 0.5));
      });
      return fin * 1000;
    };
    var arrancar = function (y) {
      desde = Date.now(); corre = true;
      candado.poner(y);
      if (frase && !frase.classList.contains('va')) { frase.t0 = desde; frase.classList.add('va'); }
      sec.classList.add('va');
      /* si la frase ya venía escribiéndose mientras subía la pantalla, se descuenta ese rato */
      var llevaba = frase && frase.t0 ? desde - frase.t0 : 0;
      relojes = [setTimeout(achicar, Math.max(400, Math.min(1400, duraEscritura() - llevaba)))];
    };
    var ver = function () {
      var r = sec.getBoundingClientRect(), alto = escena.clientHeight;
      if (corre) return;
      if (!chica) {
        if (r.top < -alto * 0.6) puesta();
        else if (r.top <= alto * 0.03) arrancar(Math.round(r.top + (window.pageYOffset || 0)));
      } else if (r.top > alto * 0.75) grande();
    };
    window.addEventListener('scroll', ver, { passive: true });
    window.addEventListener('resize', function () { medidas(); ver(); });
    /* si insiste mientras se escribe, la foto se acomoda ya; recién después se puede seguir */
    var apuro = function () { if (corre && !chica) achicar(); };
    var ultima = 0;
    window.addEventListener('wheel', function (e) {
      var ahora = Date.now(), nuevo = ahora - ultima > 320; ultima = ahora;
      if (corre && nuevo && e.deltaY > 0 && ahora - desde > 450) apuro();
    }, { passive: true });
    window.addEventListener('touchstart', function () { if (corre && Date.now() - desde > 450) apuro(); }, { passive: true });
    medidas(); ver();
  }

  /* ---------- stickers animados de a uno: pasan solos; con las flechas, tocando o deslizando van más rápido (Luz, 4/12/2026) ---------- */
  function iniciarPegatinas() {
    var caja = app.querySelector('.peg');
    if (!caja) return;
    var figuras = [].slice.call(caja.querySelectorAll('.pg')), rayas = [].slice.call(caja.querySelectorAll('.peg-rayas button'));
    var escena = caja.querySelector('.peg-escena'), i = 0, reloj = null, visto = !hasIO;
    var play = function (v) { if (!v || reduce) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    var seguir = function () {
      clearTimeout(reloj);
      caja.classList.remove('corre');
      if (!visto || reduce) return;
      void caja.offsetWidth;
      caja.classList.add('corre');
      reloj = setTimeout(function () { ir(i + 1); }, 4500);
    };
    var ir = function (k) {
      var n = figuras.length, antes = figuras[i], atras = k < i;
      k = (k + n) % n;
      if (k !== i) {
        caja.classList.toggle('atras', atras);
        antes.classList.remove('on'); antes.classList.add('sale');
        setTimeout(function () { antes.classList.remove('sale'); var v = antes.querySelector('video'); if (v && !antes.classList.contains('on')) { v.pause(); v.currentTime = 0; } }, 520);
        i = k;
        figuras[i].classList.add('on');
        rayas.forEach(function (r, x) { r.classList.toggle('on', x === i); });
      }
      if (visto) play(figuras[i].querySelector('video'));
      seguir();
    };
    caja.querySelector('.peg-fl.ant').addEventListener('click', function () { ir(i - 1); });
    caja.querySelector('.peg-fl.sig').addEventListener('click', function () { ir(i + 1); });
    rayas.forEach(function (r, x) { r.addEventListener('click', function () { ir(x); }); });
    var x0 = null, y0 = 0;
    escena.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
    escena.addEventListener('pointercancel', function () { x0 = null; });
    escena.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0, r = escena.getBoundingClientRect(); x0 = null;
      if (Math.abs(dx) > 36) ir(dx < 0 ? i + 1 : i - 1);
      else if (Math.abs(dy) < 12) ir(e.clientX - r.left < r.width / 2 ? i - 1 : i + 1);
    });
    if (hasIO) new IntersectionObserver(function (es) {
      var e = es[es.length - 1], ahora = e.isIntersecting && e.intersectionRatio >= 0.3;
      if (ahora === visto) return;
      visto = ahora;
      if (visto) { play(figuras[i].querySelector('video')); seguir(); }
      else { clearTimeout(reloj); caja.classList.remove('corre'); figuras.forEach(function (f) { var v = f.querySelector('video'); if (v) v.pause(); }); }
    }, { threshold: [0, 0.3] }).observe(caja);
    else seguir();
  }

  /* ---------- la aclaración con los lentes: aparece al pasar y se va enseguida ---------- */
  function iniciarFugaz() {
    var el = app.querySelector('.inter-banda .text.inter');
    if (!el || reduce) return;
    var pedido = false;
    var paso = function () {
      pedido = false;
      var r = el.parentNode.getBoundingClientRect(), alto = window.innerHeight || 1, c = (r.top + r.height / 2) / alto;
      var v = Math.max(0, Math.min(1, (1.02 - c) / 0.2, (c - 0.2) / 0.16));
      el.style.opacity = v.toFixed(3);
      el.style.translate = '0 ' + ((1 - v) * (c < 0.5 ? -34 : 34)).toFixed(1) + 'px';
    };
    var pedir = function () { if (!pedido) { pedido = true; requestAnimationFrame(paso); } };
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    paso();
  }

  /* ---------- los dibujos pasan de a uno mientras se ven ---------- */
  function iniciarDibujos() {
    var caja = app.querySelector('.inter-stk.dibujos');
    if (!caja || reduce || !hasIO) return;
    var d = caja.children, k = 0, reloj = null;
    var paso = function () {
      var antes = d[k]; k = (k + 1) % d.length;
      [].forEach.call(d, function (x) { x.classList.remove('va'); });
      antes.classList.remove('on'); antes.classList.add('va'); d[k].classList.add('on');
    };
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { if (!reloj) reloj = setInterval(paso, 1700); } else { clearInterval(reloj); reloj = null; }
    }).observe(caja);
  }

  /* ---------- frase que, al bajar, deja su lugar a la foto (o, con `antes`, foto que deja su lugar a la frase) ---------- */
  function iniciarFrase() {
    var sec = app.querySelector('.ff');
    if (!sec) return;
    var escena = sec.querySelector('.ff-escena'), foto = sec.querySelector('.ff-foto'), antes = sec.classList.contains('antes');
    if (reduce || !hasIO || !foto) { sec.classList.add('ver'); return; }
    var desde = 0, espera = null, visto = false;
    var pasar = function (si) {
      if (antes) { sec.classList.toggle('ver', si); sec.classList.toggle('cambia', si); } else sec.classList.toggle('foto', si);
    };
    new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        if (x.intersectionRatio >= 0.4 && !visto) { visto = true; if (!antes) sec.classList.add('ver'); desde = Date.now(); ver(); }
        else if (!x.isIntersecting) { visto = false; sec.classList.remove('ver', 'foto', 'cambia'); }
      });
    }, { threshold: [0, 0.4] }).observe(escena);
    function ver() {
      if (!visto) return;
      var fija = parseFloat(getComputedStyle(escena).top) || 0;
      var recorrido = Math.max(1, sec.offsetHeight - escena.offsetHeight), t = (fija - sec.getBoundingClientRect().top) / recorrido;
      if (t > 0.3) {
        /* lo primero se queda un momento aunque se baje de golpe */
        var falta = desde + (antes ? 900 : 1400) - Date.now();
        if (falta > 0) { if (!espera) espera = setTimeout(function () { espera = null; ver(); }, falta + 20); return; }
        pasar(true);
      } else if (t < 0.18) pasar(false);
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

  /* ---------- Alianzas: las propuestas pasan de a una (solas mientras se ven, tocando o deslizando) ---------- */
  function iniciarPase() {
    [].forEach.call(app.querySelectorAll('.pase'), function (caja) {
      var fotos = caja.closest('section').querySelectorAll('.pase-foto .pf');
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
          if (fotos.length > sig) { fotos[i].classList.remove('on'); fotos[sig].classList.add('on'); }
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
    [].forEach.call(app.querySelectorAll('.con-fondo'), formaSobreFoto);
  }
  /* Apenas se roza la foto al bajar, la pantalla se acomoda sola, la foto se mueve como un video (Preguntas frecuentes)
     y aparece el formulario encima (Luz, 4/12/2026). */
  function formaSobreFoto(s) {
    var video = !!s.querySelector('.con-foto-atras.video'), relojes = [], cerrado = false, llego = false, corre = false, antes = window.pageYOffset || 0;
    var soltarRelojes = function () { relojes.forEach(clearTimeout); relojes = []; };
    var terminar = function () { if (corre) { corre = false; candado.sacar(); } };
    var abrir = function () { cerrado = false; llego = true; s.classList.remove('cerrado'); s.classList.add('rueda', 'abre'); };
    var ocupado = function () {
      return !!s.querySelector('.encuentro .dots, .encuentro .ok') || [].some.call(s.querySelectorAll('input:not(.hp), textarea'), function (c) { return c.value || c === doc.activeElement; });
    };
    s.querySelector('.con-abrir').addEventListener('click', abrir);
    s.querySelector('.con-foto-atras').addEventListener('click', function () { if (!corre) abrir(); });
    s.querySelector('.con-cerrar').addEventListener('click', function () { soltarRelojes(); terminar(); cerrado = true; s.classList.remove('abre'); s.classList.add('cerrado'); });
    if (reduce) { abrir(); return; }
    var acomodar = function (z, ms) {
      var a = window.pageYOffset || 0, t0 = null, raiz = doc.documentElement;
      var paso = function (t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        raiz.style.scrollBehavior = 'auto';
        window.scrollTo(0, a + (z - a) * e);
        if (k < 1) requestAnimationFrame(paso); else raiz.style.scrollBehavior = '';
      };
      requestAnimationFrame(paso);
    };
    var mostrar = function () {
      soltarRelojes();
      s.classList.add('abre');
      relojes = [setTimeout(terminar, 650)];
    };
    var arrancar = function () {
      llego = true; corre = true;
      candado.poner(null);
      var tope = doc.documentElement.scrollHeight - window.innerHeight;
      acomodar(Math.min(tope, Math.round(s.getBoundingClientRect().top + (window.pageYOffset || 0))), 650);
      relojes = [setTimeout(function () { s.classList.add('rueda'); }, 120), setTimeout(mostrar, video ? 1600 : 1100)];
    };
    var ver = function () {
      var y = window.pageYOffset || 0, bajando = y > antes; antes = y;
      if (corre) return;
      var r = s.getBoundingClientRect(), alto = window.innerHeight || 1;
      if (r.top > alto * 0.98 || r.bottom < alto * 0.02) {
        /* salió de la pantalla: la próxima vez vuelve a pasar */
        if (llego && !ocupado()) { soltarRelojes(); llego = false; cerrado = false; s.classList.remove('abre', 'rueda', 'cerrado'); }
        return;
      }
      if (llego || cerrado) return;
      if (video) {
        /* recién cuando la foto ya ocupa media pantalla: antes se llevaba la página mientras todavía se miraba lo de arriba (ciclos, preguntas) */
        if (bajando && r.top < alto * 0.5 && r.bottom > alto * 0.35) arrancar();
        else if (!bajando && r.top <= alto * 0.25) abrir();
      } else if (r.top <= alto * 0.5) {
        /* la remera (Alianzas): un momento para verla y aparece el formulario */
        if (!relojes.length) relojes = [setTimeout(function () { relojes = []; abrir(); }, 900)];
      } else soltarRelojes();
    };
    window.addEventListener('scroll', ver, { passive: true });
    ver();
  }


  /* ---------- los ciclos y las preguntas entran de a uno, desde la izquierda; si aparecen varios juntos, uno detrás del otro ---------- */
  function iniciarCascada(selector, paso) {
    var lista = [].slice.call(app.querySelectorAll(selector));
    if (reduce || !hasIO || !lista.length) return;
    var libre = 0; /* momento en que puede empezar el siguiente */
    var entra = new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        var el = x.target;
        if (!x.isIntersecting || el.classList.contains('ya')) return;
        var ahora = Date.now(), cuando = Math.max(ahora, libre), espera = cuando - ahora;
        libre = cuando + paso;
        el.style.transitionDelay = espera + 'ms';
        el.classList.add('ya');
        el._listo = setTimeout(function () { el.style.transitionDelay = ''; el.classList.add('listo'); }, espera + 1250);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    var sale = new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        var el = x.target;
        if (x.isIntersecting || !el.classList.contains('ya')) return;
        clearTimeout(el._listo); el.style.transitionDelay = ''; el.classList.remove('ya', 'listo');
      });
    });
    lista.forEach(function (el) {
      el.classList.add('cae');
      entra.observe(el); sale.observe(el);
    });
  }

  /* ---------- preguntas frecuentes: la foto aparece primero; apenas se baja se va y en su lugar quedan las preguntas (Luz, 4/12/2026) ----------
     Mientras la foto está puesta la página no se mueve: el primer movimiento (dedo, ruedita, teclas o un toque) la levanta.
     Estando arriba de todo, un movimiento nuevo hacia arriba la vuelve a bajar. */
  function iniciarCortina() {
    var c = app.querySelector('.cortina');
    if (!c) return false;
    var raiz = doc.documentElement;
    if (reduce || !hasIO) { c.classList.remove('cortina'); return false; }
    var arriba = true, quieto = 0, ultima = 0, gesto = false, cascada = false, toque = null;
    var y = function () { return window.pageYOffset || 0; };
    var medir = function () { c.style.setProperty('--alto', Math.max(320, window.innerHeight - c.offsetTop) + 'px'); };
    var preguntas = function () {
      if (cascada) return;
      cascada = true;
      raiz.classList.remove('cortina-espera');
      iniciarCascada('.faq details', 130);
    };
    var poner = function (v) {
      arriba = v;
      c.classList.toggle('ida', !v);
      quieto = Date.now() + 950; gesto = true;
      if (!v) setTimeout(preguntas, 420);
    };
    var bajar = function () { if (arriba) poner(false); };
    var volver = function () { if (!arriba && y() <= 0) poner(true); };
    medir();
    window.addEventListener('resize', medir);
    raiz.classList.add('con-cortina');
    if (y() > 10 || (location.hash && location.hash !== '#inicio')) {
      /* se llegó a un punto de más abajo: la foto ya queda levantada */
      arriba = false; cascada = true; c.classList.add('sin-paso', 'ida');
      setTimeout(function () { c.classList.remove('sin-paso'); }, 100);
    } else {
      raiz.classList.add('cortina-espera');
      [].forEach.call(app.querySelectorAll('.faq details'), function (d) { d.classList.add('cae'); });
    }
    c.addEventListener('click', bajar);
    window.addEventListener('scroll', function () { if (arriba && y() > 10) bajar(); }, { passive: true });
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || !e.deltaY || (e.target.closest && e.target.closest('.menu'))) return;
      var ahora = Date.now(), sigue = ahora - ultima < 180;
      ultima = ahora;
      if (arriba) { e.preventDefault(); if (e.deltaY > 0 && !(gesto && (sigue || ahora < quieto))) bajar(); return; }
      if (gesto && (sigue || ahora < quieto)) { e.preventDefault(); return; }
      gesto = false;
      if (e.deltaY < 0 && !sigue && y() <= 0) { e.preventDefault(); volver(); }
    }, { passive: false });
    window.addEventListener('touchstart', function (e) { toque = { y: e.touches[0].clientY, s: y(), arriba: arriba }; }, { passive: true });
    window.addEventListener('touchmove', function (e) { if (toque && toque.arriba && e.touches[0].clientY - toque.y < -24) bajar(); }, { passive: true });
    window.addEventListener('touchend', function (e) {
      if (toque && !toque.arriba && toque.s <= 0 && e.changedTouches[0].clientY - toque.y > 90) volver();
      toque = null;
    }, { passive: true });
    doc.addEventListener('keydown', function (e) {
      if (!arriba || ['ArrowDown', 'PageDown', ' ', 'End'].indexOf(e.key) < 0 || (e.target.closest && e.target.closest('a,button,input,textarea,select,summary'))) return;
      e.preventDefault(); bajar();
    });
    doc.addEventListener('focusin', function (e) { if (arriba && e.target.closest && e.target.closest('.faq,.sumate,.pie')) bajar(); });
    return true;
  }

  /* ---------- aire: títulos y bloques que se van desvaneciendo al salir de la pantalla y vuelven a aparecer, atados a la ruedita o al dedo ---------- */
  function iniciarAire() {
    if (reduce) return;
    var lista = [].slice.call(app.querySelectorAll('.text .big-phrase, .text .lead, .text > .eyebrow, .text > p:not(.note), .cic-cab, .faq h2, .contacto .cta, .contacto .cta-sub'));
    lista = lista.filter(function (e) { return !e.classList.contains('escribe') && !e.closest('.escribe') && !e.closest('.encoge') && !e.closest('.con-pase') && !e.closest('.con-fondo') && !e.closest('.inter-banda') && !e.closest('.con-peg'); });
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
          frase.t0 = Date.now(); frase.classList.add('va'); sec.classList.add('va');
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
  iniciarCascada('.cic .ciclo', 420);
  if (!iniciarCortina()) iniciarCascada('.faq details', 130);
  iniciarGiros();
  iniciarEncoge();
  iniciarPegatinas();
  iniciarFugaz();
  iniciarDibujos();
  iniciarFrase();
  iniciarTitulos();
  iniciarRolido();
  iniciarPase();
  iniciarFormaFoto();
  iniciarEscritura();
  iniciarAire();
  iniciarTelon();
  iniciarMedicion(app.getAttribute('data-med'));
  ajustarCreditos();
  vigilarVideos();
  logo.escribir();
  vigilarPortada();
})();
