/* Gestión orientada a objetos de LocalStorage para preferencias de interfaz */
class PreferenciasStorage {
  constructor(prefijo = 'ce_') {
    this.prefijo = prefijo;
  }

  obtener(clave, valorPorDefecto = '') {
    try {
      const val = localStorage.getItem(this.prefijo + clave);
      return val !== null ? val : valorPorDefecto;
    } catch (e) {
      return valorPorDefecto;
    }
  }

  guardar(clave, valor) {
    try {
      if (valor === '' || valor === null || valor === undefined) {
        localStorage.removeItem(this.prefijo + clave);
      } else {
        localStorage.setItem(this.prefijo + clave, String(valor));
      }
    } catch (e) {
      // Ignorar si el almacenamiento está restringido
    }
  }
}

const Preferencias = new PreferenciasStorage();
