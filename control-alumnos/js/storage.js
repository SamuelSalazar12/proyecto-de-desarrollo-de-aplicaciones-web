/* Capa de datos del prototipo.
   Usa localStorage como "base de datos" de mentira.
   Cuando pases a PHP + MySQL, solo reemplazas estas funciones por fetch(). */
const DB = {
  leer(tabla) {
    try { return JSON.parse(localStorage.getItem(tabla)) || []; }
    catch (e) { return []; }
  },
  guardar(tabla, datos) { localStorage.setItem(tabla, JSON.stringify(datos)); },
  nuevoId(lista) { return lista.length ? Math.max(...lista.map(x => x.id)) + 1 : 1; },

  // Datos de ejemplo la primera vez
  iniciar() {
    if (localStorage.getItem('carreras')) return;
    this.guardar('carreras', [
      { id: 1, clave: 'LM',  nombre: 'Licenciatura en Matemáticas' },
      { id: 2, clave: 'LCC', nombre: 'Licenciatura en Ciencias de la Computación' },
      { id: 3, clave: 'ISW', nombre: 'Ingeniería de Software' }
    ]);
    this.guardar('alumnos', [
      { id: 1, matricula: 'A2024001', nombre: 'Ana López Pérez', correo: 'ana@correo.com',  carreraId: 2, foto: '' },
      { id: 2, matricula: 'A2024002', nombre: 'Luis Chan Uc',    correo: 'luis@correo.com', carreraId: 3, foto: '' }
    ]);
  }
};
DB.iniciar();
