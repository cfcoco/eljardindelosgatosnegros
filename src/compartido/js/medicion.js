/* ==========================================================================
   Medición de visitas (Google Analytics 4) con aviso de cookies.
   Compartido por el dossier y la página de links.
   - No carga nada de Google hasta que la persona toca "Sí, dale".
   - La respuesta queda guardada en este navegador (localStorage) y no se vuelve a preguntar.
   - El ID de medición (G-…) está en contenido/sitio.json → medicion.id.
   ========================================================================== */
var CLAVE = 'jardin-cookies';

function cargarGoogle(id) {
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', id, { anonymize_ip: true });
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  document.head.appendChild(s);
}

function leer() { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } }
function guardar(v) { try { localStorage.setItem(CLAVE, v); } catch (e) { /* sin almacenamiento: se vuelve a preguntar la próxima vez */ } }

export function iniciarMedicion(id, textos) {
  if (!id) return;
  var respuesta = leer();
  if (respuesta === 'si') return cargarGoogle(id);
  if (respuesta === 'no') return;
  var T = textos || {};
  var aviso = document.createElement('div');
  aviso.className = 'cookies';
  aviso.setAttribute('role', 'dialog');
  aviso.setAttribute('aria-label', 'Cookies');
  var p = document.createElement('p');
  p.textContent = T.texto || 'Usamos cookies solo para saber cuánta gente visita el sitio y mejorarlo. No guardamos tu nombre ni tus datos. ¿Nos dejás medir?';
  var fila = document.createElement('div');
  var si = document.createElement('button'), no = document.createElement('button');
  si.type = no.type = 'button';
  si.className = 'si'; no.className = 'no';
  si.textContent = T.si || 'Sí, dale';
  no.textContent = T.no || 'No, gracias';
  fila.appendChild(si); fila.appendChild(no);
  aviso.appendChild(p); aviso.appendChild(fila);
  si.addEventListener('click', function () { guardar('si'); aviso.remove(); cargarGoogle(id); });
  no.addEventListener('click', function () { guardar('no'); aviso.remove(); });
  document.body.appendChild(aviso);
}
