/* CRUD de alumnos (vinculado a carreras) con Drag&Drop, subida real y exportación CSV/XML */
(async () => {
  await requerirSesion();

  const form = document.getElementById('formAlumno');
  const tbody = document.getElementById('tbodyAlumnos');
  const buscador = document.getElementById('buscar');
  const filtroCarrera = document.getElementById('filtroCarrera');
  const vistaFoto = document.getElementById('vistaFoto');
  const quitarFotoBtn = document.getElementById('quitarFoto');
  const zonaDrop = document.getElementById('zonaDrop');

  let editandoId = null;
  let fotoActual = '';
  let archivoSeleccionado = null;
  let alumnosCache = [];

  // Recuperar preferencias guardadas en localStorage
  buscador.value = Preferencias.obtener('busquedaAlumnos', '');

  async function cargarCarreras() {
    try {
      const res = await API.get('api/carreras.php');
      const carreras = res.datos || [];
      const opciones = carreras
        .map(c => `<option value="${c.id}">${esc(c.clave)} - ${esc(c.nombre)}</option>`)
        .join('');

      form.carreraId.innerHTML = '<option value="">Selecciona una carrera</option>' + opciones;
      filtroCarrera.innerHTML = '<option value="">Todas las carreras</option>' + opciones;
      filtroCarrera.value = Preferencias.obtener('filtroCarrera', '');
    } catch (err) {
      alert('No se pudieron cargar las carreras: ' + err.message);
    }
  }

  function validar() {
    const f = form;
    return [
      marcarError(f.matricula, /^[A-Za-z]\d{7}$/.test(f.matricula.value.trim()) ? '' : 'Formato: una letra y 7 números (A2024001).'),
      marcarError(f.nombre, f.nombre.value.trim().length >= 5 ? '' : 'Escribe el nombre completo.'),
      marcarError(f.correo, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.value.trim()) ? '' : 'Correo no válido.'),
      marcarError(f.carreraId, f.carreraId.value ? '' : 'Elige una carrera.'),
    ].every(Boolean);
  }

  async function dibujarTabla() {
    const q = buscador.value.trim();
    const fc = filtroCarrera.value;
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (fc) params.set('carrera_id', fc);

    try {
      const res = await API.get(`api/alumnos.php?${params.toString()}`);
      alumnosCache = res.datos || [];

      tbody.innerHTML = alumnosCache.length ? alumnosCache.map(a => `
        <tr>
          <td>${a.foto ? `<img src="${esc(a.foto)}" alt="Foto de ${esc(a.nombre)}">` : '—'}</td>
          <td>${esc(a.matricula)}</td>
          <td>${esc(a.nombre)}</td>
          <td>${esc(a.correo)}</td>
          <td>${esc(a.carrera_nombre || 'Sin carrera')}</td>
          <td class="col-acciones">
            <button type="button" class="btn sec chico" data-editar="${a.id}">Editar</button>
            <button type="button" class="btn peligro chico" data-eliminar="${a.id}">Eliminar</button>
          </td>
        </tr>`).join('') : '<tr><td colspan="6" class="vacio">No hay alumnos que mostrar.</td></tr>';

      document.getElementById('total').textContent = alumnosCache.length;
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6" class="vacio">${esc(err.message)}</td></tr>`;
      document.getElementById('total').textContent = '0';
    }
  }

  function actualizarVistaPrevia(src) {
    if (src) {
      vistaFoto.src = src;
      vistaFoto.hidden = false;
      quitarFotoBtn.hidden = false;
    } else {
      vistaFoto.src = '';
      vistaFoto.hidden = true;
      quitarFotoBtn.hidden = true;
    }
  }

  function limpiar() {
    form.reset();
    editandoId = null;
    fotoActual = '';
    archivoSeleccionado = null;
    actualizarVistaPrevia('');
    form.querySelectorAll('.invalido').forEach(c => marcarError(c, ''));
    zonaDrop.classList.remove('invalido', 'activo');
    document.getElementById('titulo').textContent = 'Nuevo alumno';
  }

  function procesarArchivoFoto(archivo) {
    if (!archivo) return;
    if (!['image/jpeg', 'image/png'].includes(archivo.type) || archivo.size > 500 * 1024) {
      marcarError(zonaDrop, 'Solo JPG o PNG de máximo 500 KB.');
      form.foto.value = '';
      return;
    }
    marcarError(zonaDrop, '');
    archivoSeleccionado = archivo;

    const lector = new FileReader();
    lector.onload = () => actualizarVistaPrevia(lector.result);
    lector.readAsDataURL(archivo);
  }

  // Selección tradicional de archivo
  form.foto.addEventListener('change', () => {
    procesarArchivoFoto(form.foto.files[0]);
  });

  // Funcionalidad Drag & Drop sobre la zona de fotografía
  ['dragenter', 'dragover'].forEach(evento => {
    zonaDrop.addEventListener(evento, e => {
      e.preventDefault();
      e.stopPropagation();
      zonaDrop.classList.add('activo');
    });
  });

  ['dragleave', 'drop'].forEach(evento => {
    zonaDrop.addEventListener(evento, e => {
      e.preventDefault();
      e.stopPropagation();
      zonaDrop.classList.remove('activo');
    });
  });

  zonaDrop.addEventListener('drop', e => {
    const archivos = e.dataTransfer?.files;
    if (archivos && archivos.length > 0) {
      procesarArchivoFoto(archivos[0]);
    }
  });

  quitarFotoBtn.addEventListener('click', () => {
    archivoSeleccionado = null;
    fotoActual = '';
    form.foto.value = '';
    actualizarVistaPrevia('');
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validar()) return;

    const fd = new FormData();
    if (editandoId) fd.append('id', String(editandoId));
    fd.append('matricula', form.matricula.value.trim().toUpperCase());
    fd.append('nombre', form.nombre.value.trim());
    fd.append('correo', form.correo.value.trim());
    fd.append('carrera_id', form.carreraId.value);
    fd.append('foto_actual', fotoActual);
    if (archivoSeleccionado) {
      fd.append('foto', archivoSeleccionado);
    }

    try {
      await API.postForm('api/alumnos.php', fd);
      limpiar();
      await dibujarTabla();
    } catch (err) {
      if (err.campo === 'matricula') marcarError(form.matricula, err.message);
      else if (err.campo === 'nombre') marcarError(form.nombre, err.message);
      else if (err.campo === 'correo') marcarError(form.correo, err.message);
      else if (err.campo === 'carreraId') marcarError(form.carreraId, err.message);
      else if (err.campo === 'foto') marcarError(zonaDrop, err.message);
      else alert(err.message);
    }
  });

  tbody.addEventListener('click', async e => {
    const btnEditar = e.target.closest('[data-editar]');
    if (btnEditar) {
      const id = Number(btnEditar.dataset.editar);
      const a = alumnosCache.find(x => Number(x.id) === id);
      if (!a) return;

      editandoId = id;
      fotoActual = a.foto || '';
      archivoSeleccionado = null;
      form.foto.value = '';
      form.matricula.value = a.matricula;
      form.nombre.value = a.nombre;
      form.correo.value = a.correo;
      form.carreraId.value = a.carrera_id;
      actualizarVistaPrevia(fotoActual);
      document.getElementById('titulo').textContent = 'Editar alumno';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const btnEliminar = e.target.closest('[data-eliminar]');
    if (btnEliminar) {
      const id = Number(btnEliminar.dataset.eliminar);
      if (!confirm('¿Eliminar este alumno?')) return;
      try {
        await API.delete(`api/alumnos.php?id=${id}`);
        if (editandoId === id) limpiar();
        await dibujarTabla();
      } catch (err) {
        alert(err.message);
      }
    }
  });

  // Descarga de archivos generados desde el servidor (CSV y XML)
  document.getElementById('exportar').addEventListener('click', () => {
    location.href = 'api/exportar.php?formato=csv';
  });

  document.getElementById('exportarXml').addEventListener('click', () => {
    location.href = 'api/exportar.php?formato=xml';
  });

  document.getElementById('cancelar').addEventListener('click', limpiar);
  document.getElementById('imprimir').addEventListener('click', () => window.print());
  document.getElementById('salir').addEventListener('click', cerrarSesion);

  buscador.addEventListener('input', () => {
    Preferencias.guardar('busquedaAlumnos', buscador.value.trim());
    dibujarTabla();
  });

  filtroCarrera.addEventListener('change', () => {
    Preferencias.guardar('filtroCarrera', filtroCarrera.value);
    dibujarTabla();
  });

  await cargarCarreras();
  await dibujarTabla();
})();
