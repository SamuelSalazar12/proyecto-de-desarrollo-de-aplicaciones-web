/* Sesión simulada con sessionStorage*/
const USUARIO = 'admin', CLAVE = '1234';

function haySesion() { return sessionStorage.getItem('usuario') !== null; }

// Llamar al inicio de cada página protegida
function requerirSesion() {
  if (!haySesion()) location.href = 'index.html';
}
function cerrarSesion() {
  sessionStorage.removeItem('usuario');
  location.href = 'index.html';
}

// ----- Solo en la página de login -----
const formLogin = document.getElementById('formLogin');
if (formLogin) {
  if (haySesion()) location.href = 'alumnos.html';

  const inpUser = document.getElementById('usuario');
  const inpPass = document.getElementById('clave');
  const chkRec  = document.getElementById('recordar');

  // Cookie: rellena el usuario
  inpUser.value = leerCookie('ultimoUsuario');
  chkRec.checked = inpUser.value !== '';

  formLogin.addEventListener('submit', e => {
    e.preventDefault();
    const okU = marcarError(inpUser, inpUser.value.trim() ? '' : 'Escribe tu usuario.');
    const okP = marcarError(inpPass, inpPass.value ? '' : 'Escribe tu contraseña.');
    if (!okU || !okP) return;

    if (inpUser.value.trim() === USUARIO && inpPass.value === CLAVE) {
      sessionStorage.setItem('usuario', USUARIO);
      chkRec.checked ? guardarCookie('ultimoUsuario', USUARIO, 30) : borrarCookie('ultimoUsuario');
      location.href = 'alumnos.html';
    } else {
      marcarError(inpPass, 'Usuario o contraseña incorrectos.');
    }
  });
}
