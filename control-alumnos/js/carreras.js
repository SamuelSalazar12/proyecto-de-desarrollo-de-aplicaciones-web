/* CRUD de carreras conectado a PHP + MySQL via AJAX/JSON */
(async () => {
  await requerirSesion();

  const form = document.getElementById('formCarrera');
  const tbody = document.getElementById('tbodyCarreras');
  const buscador = document.getElementById('buscar');
  let editandoId = null;
  let carrerasCache = [];

  // Recuperar búsqueda guardada en localStorage
  buscador.value = Preferencias.obtener('busquedaCarreras', '');

  function validar() {
    const okC = marcarError(form.clave, /^[A-Za-z]{2,6}$/.test(form.clave.value.trim()) ? '' : 'Usa de 2 a 6 letras.');
    const okN = marcarError(form.nombre, form.nombre.value.trim().length >= 5 ? '' : 'Mínimo 5 caracteres.');
    return okC && okN;
  }

  async function dibujarTabla() {
    const q = buscador.value.trim();
    try {
      const res = await API.get(`api/carreras.php?q=${encodeURIComponent(q)}`);
      carrerasCache = res.datos || [];

      tbody.innerHTML = carrerasCache.length ? carrerasCache.map(c => `
        <tr>
          <td>${esc(c.clave)}</td>
          <td>${esc(c.nombre)}</td>
          <td class="col-acciones">
            <button type="button" class="btn sec chico" data-editar="${c.id}">Editar</button>
            <button type="button" class="btn peligro chico" data-eliminar="${c.id}">Eliminar</button>
          </td>
        </tr>`).join('') : '<tr><td colspan="3" class="vacio">No hay carreras que mostrar.</td></tr>';
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="3" class="vacio">${esc(err.message)}</td></tr>`;
    }
  }

  function limpiar() {
    form.reset();
    editandoId = null;
    form.querySelectorAll('.invalido').forEach(c => marcarError(c, ''));
    document.getElementById('titulo').textContent = 'Nueva carrera';
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validar()) return;

    const datos = {
      id: editandoId || 0,
      clave: form.clave.value.trim().toUpperCase(),
      nombre: form.nombre.value.trim(),
    };

    try {
      await API.postJson('api/carreras.php', datos);
      limpiar();
      await dibujarTabla();
    } catch (err) {
      if (err.campo === 'clave') marcarError(form.clave, err.message);
      else if (err.campo === 'nombre') marcarError(form.nombre, err.message);
      else alert(err.message);
    }
  });

  tbody.addEventListener('click', async e => {
    const btnEditar = e.target.closest('[data-editar]');
    if (btnEditar) {
      const id = Number(btnEditar.dataset.editar);
      const c = carrerasCache.find(x => Number(x.id) === id);
      if (!c) return;
      editandoId = id;
      form.clave.value = c.clave;
      form.nombre.value = c.nombre;
      document.getElementById('titulo').textContent = 'Editar carrera';
      form.clave.focus();
      return;
    }

    const btnEliminar = e.target.closest('[data-eliminar]');
    if (btnEliminar) {
      const id = Number(btnEliminar.dataset.eliminar);
      if (!confirm('¿Eliminar esta carrera?')) return;
      try {
        await API.delete(`api/carreras.php?id=${id}`);
        if (editandoId === id) limpiar();
        await dibujarTabla();
      } catch (err) {
        alert(err.message);
      }
    }
  });

  document.getElementById('cancelar').addEventListener('click', limpiar);
  buscador.addEventListener('input', () => {
    Preferencias.guardar('busquedaCarreras', buscador.value.trim());
    dibujarTabla();
  });
  document.getElementById('salir').addEventListener('click', cerrarSesion);

  await dibujarTabla();
})();
