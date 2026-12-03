/* Funciones de ayuda reutilizables */

// Cookies
function guardarCookie(nombre, valor, dias) {
  const fecha = new Date(Date.now() + dias * 864e5).toUTCString();
  document.cookie = `${nombre}=${encodeURIComponent(valor)}; expires=${fecha}; path=/; SameSite=Lax`;
}

function leerCookie(nombre) {
  const par = document.cookie.split('; ').find(c => c.startsWith(nombre + '='));
  return par ? decodeURIComponent(par.split('=')[1]) : '';
}

function borrarCookie(nombre) {
  guardarCookie(nombre, '', -1);
}

// Evita que texto del usuario se interprete como HTML (protección XSS)
function esc(texto) {
  const d = document.createElement('div');
  d.textContent = texto ?? '';
  return d.innerHTML;
}

// Muestra u oculta el mensaje de error bajo un campo
function marcarError(campo, mensaje) {
  campo.classList.toggle('invalido', !!mensaje);
  const contenedor = campo.closest('div');
  const p = contenedor ? contenedor.querySelector('.error') : null;
  if (p) p.textContent = mensaje || '';
  return !mensaje;
}
