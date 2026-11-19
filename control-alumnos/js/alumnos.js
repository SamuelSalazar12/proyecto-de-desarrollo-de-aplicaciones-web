/* CRUD de alumnos (vinculado a carreras) */
requerirSesion();

const form = document.getElementById('formAlumno');
const tbody = document.getElementById('tbodyAlumnos');
const buscador = document.getElementById('buscar');
const filtroCarrera = document.getElementById('filtroCarrera');
const vistaFoto = document.getElementById('vistaFoto');
let editandoId = null, fotoActual = '';

// Genera dinámicamente las opciones de carrera (formulario y filtro)
function cargarCarreras() {
  const opciones = DB.leer('carreras')
    .map(c => `<option value="${c.id}">${esc(c.clave)} - ${esc(c.nombre)}</option>`).join('');
  form.carreraId.innerHTML = '<option value="">Selecciona una carrera</option>' + opciones;
  filtroCarrera.innerHTML = '<option value="">Todas las carreras</option>' + opciones;
  filtroCarrera.value = localStorage.getItem('filtroCarrera') || ''; // recuerda el último filtro
}

function validar() {
  const f = form;
  return [
    marcarError(f.matricula, /^[A-Za-z]\d{7}$/.test(f.matricula.value.trim()) ? '' : 'Formato: una letra y 7 números (A2024001).'),
    marcarError(f.nombre, f.nombre.value.trim().length >= 5 ? '' : 'Escribe el nombre completo.'),
    marcarError(f.correo, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.value.trim()) ? '' : 'Correo no válido.'),
    marcarError(f.carreraId, f.carreraId.value ? '' : 'Elige una carrera.')
  ].every(Boolean);
}

function dibujarTabla() {
  const carreras = DB.leer('carreras');
  const q = buscador.value.trim().toLowerCase();
  const fc = filtroCarrera.value;
  const lista = DB.leer('alumnos').filter(a =>
    (a.matricula + ' ' + a.nombre + ' ' + a.correo).toLowerCase().includes(q) &&
    (!fc || String(a.carreraId) === fc));

  tbody.innerHTML = lista.length ? lista.map(a => {
    const car = carreras.find(c => c.id === a.carreraId);
    return `<tr>
      <td>${a.foto ? `<img src="${a.foto}" alt="Foto de ${esc(a.nombre)}">` : '—'}</td>
      <td>${esc(a.matricula)}</td><td>${esc(a.nombre)}</td><td>${esc(a.correo)}</td>
      <td>${car ? esc(car.nombre) : 'Sin carrera'}</td>
      <td class="col-acciones">
        <button class="btn sec chico" onclick="editar(${a.id})">Editar</button>
        <button class="btn peligro chico" onclick="eliminar(${a.id})">Eliminar</button>
      </td></tr>`;
  }).join('') : '<tr><td colspan="6" class="vacio">No hay alumnos que mostrar.</td></tr>';
  document.getElementById('total').textContent = lista.length;
}

function limpiar() {
  form.reset(); editandoId = null; fotoActual = ''; vistaFoto.hidden = true;
  form.querySelectorAll('.invalido').forEach(c => marcarError(c, ''));
  document.getElementById('titulo').textContent = 'Nuevo alumno';
}

// Foto: se valida tipo y tamaño; en el prototipo se guarda como texto
form.foto.addEventListener('change', () => {
  const archivo = form.foto.files[0];
  if (!archivo) return;
  if (!['image/jpeg', 'image/png'].includes(archivo.type) || archivo.size > 500 * 1024) {
    marcarError(form.foto, 'Solo JPG o PNG de máximo 500 KB.');
    form.foto.value = ''; return;
  }
  marcarError(form.foto, '');
  const lector = new FileReader();
  lector.onload = () => { fotoActual = lector.result; vistaFoto.src = fotoActual; vistaFoto.hidden = false; };
  lector.readAsDataURL(archivo);
});

form.addEventListener('submit', e => {
  e.preventDefault();
  if (!validar()) return;
  const lista = DB.leer('alumnos');
  const datos = {
    matricula: form.matricula.value.trim().toUpperCase(),
    nombre: form.nombre.value.trim(),
    correo: form.correo.value.trim(),
    carreraId: Number(form.carreraId.value),
    foto: fotoActual
  };
  if (lista.some(a => a.matricula === datos.matricula && a.id !== editandoId))
    return marcarError(form.matricula, 'Esa matrícula ya está registrada.');

  if (editandoId) Object.assign(lista.find(a => a.id === editandoId), datos);
  else lista.push({ id: DB.nuevoId(lista), ...datos });

  DB.guardar('alumnos', lista);
  limpiar(); dibujarTabla();
});

function editar(id) {
  const a = DB.leer('alumnos').find(x => x.id === id);
  editandoId = id; fotoActual = a.foto;
  form.matricula.value = a.matricula; form.nombre.value = a.nombre;
  form.correo.value = a.correo; form.carreraId.value = a.carreraId;
  vistaFoto.src = a.foto; vistaFoto.hidden = !a.foto;
  document.getElementById('titulo').textContent = 'Editar alumno';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function eliminar(id) {
  if (!confirm('¿Eliminar este alumno?')) return;
  DB.guardar('alumnos', DB.leer('alumnos').filter(a => a.id !== id));
  dibujarTabla();
}

// Descarga los alumnos como archivo CSV
document.getElementById('exportar').addEventListener('click', () => {
  const carreras = DB.leer('carreras');
  const filas = DB.leer('alumnos').map(a => {
    const c = carreras.find(x => x.id === a.carreraId);
    return [a.matricula, a.nombre, a.correo, c ? c.nombre : ''].map(v => `"${v}"`).join(',');
  });
  const blob = new Blob(['\ufeffMatrícula,Nombre,Correo,Carrera\n' + filas.join('\n')], { type: 'text/csv' });
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(blob);
  enlace.download = 'alumnos.csv';
  enlace.click();
});

document.getElementById('cancelar').addEventListener('click', limpiar);
document.getElementById('imprimir').addEventListener('click', () => window.print());
document.getElementById('salir').addEventListener('click', cerrarSesion);
buscador.addEventListener('input', dibujarTabla);
filtroCarrera.addEventListener('change', () => {
  localStorage.setItem('filtroCarrera', filtroCarrera.value);
  dibujarTabla();
});
cargarCarreras();
dibujarTabla();
