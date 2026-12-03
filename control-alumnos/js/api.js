/* Cliente AJAX + JSON orientado a objetos para consumir los servicios Web PHP */
class ApiService {
  async request(url, opciones = {}) {
    const headers = {
      'X-Requested-With': 'XMLHttpRequest',
      ...(opciones.headers || {}),
    };

    const respuesta = await fetch(url, {
      credentials: 'same-origin',
      ...opciones,
      headers,
    });

    if (respuesta.status === 401 && !url.includes('auth.php')) {
      sessionStorage.removeItem('usuario');
      location.href = 'index.html';
      throw new Error('Sesión expirada');
    }

    let datos = {};
    try {
      datos = await respuesta.json();
    } catch (e) {
      throw new Error('Respuesta inválida del servidor.');
    }

    if (!respuesta.ok || datos.ok === false) {
      const err = new Error(datos.mensaje || 'Error en la operación.');
      err.campo = datos.campo || null;
      err.status = respuesta.status;
      throw err;
    }

    return datos;
  }

  get(url) {
    return this.request(url, { method: 'GET' });
  }

  postJson(url, cuerpo) {
    return this.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
  }

  postForm(url, formData) {
    return this.request(url, {
      method: 'POST',
      body: formData,
    });
  }

  delete(url) {
    return this.request(url, { method: 'DELETE' });
  }
}

const API = new ApiService();
