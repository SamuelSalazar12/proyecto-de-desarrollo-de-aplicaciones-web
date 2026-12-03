/* Manejo de sesión con PHP + sessionStorage + Cookies */
function haySesionLocal() {
  return sessionStorage.getItem('usuario') !== null;
}

// Verifica la sesión activa contra el servidor PHP
async function requerirSesion() {
  if (!haySesionLocal()) {
    location.href = 'index.html';
    return;
  }
  try {
    const res = await API.get('api/auth.php?accion=verificar');
    if (!res.autenticado) {
      sessionStorage.removeItem('usuario');
      location.href = 'index.html';
    }
  } catch (e) {
    sessionStorage.removeItem('usuario');
    location.href = 'index.html';
  }
}

async function cerrarSesion() {
  try {
    await API.postJson('api/auth.php?accion=logout', {});
  } catch (e) {
    // Continuar con limpieza local aunque falle la red
  }
  sessionStorage.removeItem('usuario');
  location.href = 'index.html';
}

// ----- Solo en la página de login -----
const formLogin = document.getElementById('formLogin');
if (formLogin) {
  (async () => {
    try {
      const res = await API.get('api/auth.php?accion=verificar');
      if (res.autenticado) {
        sessionStorage.setItem('usuario', res.usuario);
        location.href = 'alumnos.html';
        return;
      }
    } catch (e) {
      // Permanecer en login
    }
  })();

  const inpUser = document.getElementById('usuario');
  const inpPass = document.getElementById('clave');
  const chkRec  = document.getElementById('recordar');

  // Cookie: rellena el último usuario recordado
  inpUser.value = leerCookie('ultimoUsuario');
  chkRec.checked = inpUser.value !== '';

  formLogin.addEventListener('submit', async e => {
    e.preventDefault();
    const okU = marcarError(inpUser, inpUser.value.trim() ? '' : 'Escribe tu usuario.');
    const okP = marcarError(inpPass, inpPass.value ? '' : 'Escribe tu contraseña.');
    if (!okU || !okP) return;

    try {
      const res = await API.postJson('api/auth.php?accion=login', {
        usuario: inpUser.value.trim(),
        clave: inpPass.value,
        recordar: chkRec.checked,
      });

      sessionStorage.setItem('usuario', res.usuario);
      if (chkRec.checked) {
        guardarCookie('ultimoUsuario', res.usuario, 30);
      } else {
        borrarCookie('ultimoUsuario');
      }
      location.href = 'alumnos.html';
    } catch (err) {
      marcarError(inpPass, err.message || 'Usuario o contraseña incorrectos.');
    }
  });
}
