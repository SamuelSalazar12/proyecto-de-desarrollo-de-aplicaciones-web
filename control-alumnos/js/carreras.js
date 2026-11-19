/* CRUD de carreras */
requerirSesion();

const form = document.getElementById('formCarrera');
const tbody = document.getElementById('tbodyCarreras');
const buscador = document.getElementById('buscar');
let editandoId = null;

function validar() {
  const okC = marcarError(form.clave, /^[A-Za-z]{2,6}$/.test(form.clave.value.trim()) ? '' : 'Usa de 2 a 6 letras.');
  const okN = marcarError(form.nombre, form.nombre.value.trim().length >= 5 ? '' : 'Mínimo 5 caracteres.');
  return okC && okN;
}

function dibujarTabla() {
  const q = buscador.value.trim().toLowerCase();
  const lista = DB.leer('carreras').filter(c => (c.clave + ' ' + c.nombre).toLowerCase().includes(q));
  tbody.innerHTML = lista.length ? lista.map(c => `
    <tr>
      <td>${esc(c.clave)}</td><td>${esc(c.nombre)}</td>
      <td class="col-acciones">
        <button class="btn sec chico" onclick="editar(${c.id})">Editar</button>
        <button class="btn peligro chico" onclick="eliminar(${c.id})">Eliminar</button>
      </td>
    </tr>`).join('') : '<tr><td colspan="3" class="vacio">No hay carreras que mostrar.</td></tr>';
}

function limpiar() {
  form.reset(); editandoId = null;
  form.querySelectorAll('.invalido').forEach(c => marcarError(c, ''));
  document.getElementById('titulo').textContent = 'Nueva carrera';
}

form.addEventListener('submit', e => {
  e.preventDefault();
  if (!validar()) return;
  const lista = DB.leer('carreras');
  const datos = { clave: form.clave.value.trim().toUpperCase(), nombre: form.nombre.value.trim() };

  if (lista.some(c => c.clave === datos.clave && c.id !== editandoId))
    return marcarError(form.clave, 'Esa clave ya existe.');

  if (editandoId) Object.assign(lista.find(c => c.id === editandoId), datos);
  else lista.push({ id: DB.nuevoId(lista), ...datos });

  DB.guardar('carreras', lista);
  limpiar(); dibujarTabla();
});

function editar(id) {
  const c = DB.leer('carreras').find(x => x.id === id);
  editandoId = id;
  form.clave.value = c.clave; form.nombre.value = c.nombre;
  document.getElementById('titulo').textContent = 'Editar carrera';
  form.clave.focus();
}

function eliminar(id) {
  // No se puede borrar una carrera con alumnos asignados
  if (DB.leer('alumnos').some(a => a.carreraId === id))
    return alert('No puedes eliminar esta carrera: tiene alumnos asignados.');
  if (!confirm('¿Eliminar esta carrera?')) return;
  DB.guardar('carreras', DB.leer('carreras').filter(c => c.id !== id));
  dibujarTabla();
}

document.getElementById('cancelar').addEventListener('click', limpiar);
buscador.addEventListener('input', dibujarTabla);
document.getElementById('salir').addEventListener('click', cerrarSesion);
dibujarTabla();
