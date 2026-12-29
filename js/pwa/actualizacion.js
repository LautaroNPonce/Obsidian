// Sin conexión y «Hay una versión nueva». La app nunca cambia sola mientras se la usa.

function mostrarAviso(alTocar) {
  document.getElementById('aviso-actualizar').onclick = alTocar;
  document.getElementById('aviso-version').hidden = false;
}

// `antesDeRecargar` guarda lo que esté a medias: recargar bloquea la app.
export function registrarServiceWorker(antesDeRecargar) {
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  let controlada = !!sw.controller; // falso solo en la primera instalación
  let pedida = false;               // «Actualizar» tocado en esta pestaña

  const avisar = worker => mostrarAviso(async () => {
    await antesDeRecargar();
    pedida = true;
    worker.postMessage('activar');
  });

  sw.addEventListener('controllerchange', () => {
    if (pedida) { pedida = false; location.reload(); return; }
    if (!controlada) { controlada = true; return; }
    // La activó otra pestaña: esta sigue con los archivos viejos hasta recargar.
    mostrarAviso(async () => { await antesDeRecargar(); location.reload(); });
  });

  window.addEventListener('load', async () => {
    const registro = await sw.register('./sw.js').catch(() => null);
    if (!registro) return;
    if (registro.waiting && sw.controller) avisar(registro.waiting);
    registro.addEventListener('updatefound', () => {
      const nuevo = registro.installing;
      nuevo.addEventListener('statechange', () => { if (nuevo.state === 'installed' && sw.controller) avisar(nuevo); });
    });
    // La app instalada puede pasar días sin recargar: se busca al volver a ella.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) registro.update().catch(() => { }); });
  });
}
