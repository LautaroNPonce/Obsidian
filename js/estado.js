// Lo que hay en memoria mientras la app está abierta. Todo se vacía al bloquear.

export const estado = {
  ck: null,            // clave de cifrado; null = bloqueada
  vaults: {},
  av: 'personal',      // bóveda activa
  entries: [],         // entradas de la bóveda activa
  editId: null,
  lastGen: '',
  genCopiada: '',      // copiada del generador y todavía sin guardar
  af: 'all',           // filtro de categoría
  pendiente: null,     // lo que falta confirmar: crear, pasar, recuperar o cambiar la clave
  archivo: null,       // backup elegido para restaurar
  ocupado: false,      // derivando una clave: un segundo toque no arranca otra
  alSecs: 300,
  idleSecs: 0,
  pendingImport: null,
  logCache: [],
  // Bóveda y llaves tal como esta pestaña las leyó o escribió por última vez. Si el
  // almacenamiento ya no coincide, otra pestaña lo cambió y no se pisa.
  vistoV: null,
  vistoLlave: null,
  turnoFlujo: 0,       // cambia con «Volver» o al bloquear: lo que estaba calculando se descarta
  turnoModal: 0,       // cambia al abrir o cerrar un diálogo: así «Cancelar» frena de verdad
};
export function getE() { return (estado.vaults[estado.av]?.entries) || []; }
