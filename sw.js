// Cambiar este número en cada publicación que toque archivos de la app: es lo que
// hace que los celulares bajen la versión nueva y muestren el aviso.
const CACHE = 'obsidian-v7';

// Solo archivos propios. Los de terceros (CDN y fuentes) no se guardan acá: si el
// CDN devolviera algo comprometido, quedaría en el dispositivo.
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './css/acceso.css',
  './css/base.css',
  './css/boveda.css',
  './css/componentes.css',
  './css/dialogos.css',
  './css/paneles.css',
  './css/pantallas.css',
  './css/principal.css',
  './js/acciones.js',
  './js/app.js',
  './js/cifrado/argon.js',
  './js/cifrado/cifrado.js',
  './js/cifrado/codigos.js',
  './js/cifrado/sobre.js',
  './js/datos/almacen.js',
  './js/datos/archivo-backup.js',
  './js/datos/avisos.js',
  './js/datos/boveda.js',
  './js/datos/registro.js',
  './js/estado.js',
  './js/pantallas/actividad.js',
  './js/pantallas/ajustes.js',
  './js/pantallas/alertas.js',
  './js/pantallas/backup.js',
  './js/pantallas/borrador.js',
  './js/pantallas/bovedas.js',
  './js/pantallas/cambio-clave.js',
  './js/pantallas/codigos-papel.js',
  './js/pantallas/desbloqueo.js',
  './js/pantallas/entrada.js',
  './js/pantallas/generador.js',
  './js/pantallas/historial.js',
  './js/pantallas/inicio.js',
  './js/pantallas/lista.js',
  './js/pantallas/principal.js',
  './js/pantallas/recuperar.js',
  './js/pantallas/restaurar.js',
  './js/pwa/actualizacion.js',
  './js/pwa/instalar.js',
  './js/sesion/autobloqueo.js',
  './js/sesion/bloqueo.js',
  './js/sesion/claves.js',
  './js/ui/fortaleza.js',
  './js/ui/modal.js',
  './js/ui/pantalla.js',
  './js/ui/portapapeles.js',
  './js/ui/texto.js',
  './js/ui/toast.js',
  './vendor/argon2.umd.min.js',
];

// `reload` se saltea la caché HTTP: así no se mezclan archivos de dos versiones.
// Si falta uno solo, la instalación falla y sigue la versión anterior completa.
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
  );
});

// La versión nueva espera hasta que la persona toca «Actualizar».
self.addEventListener('message', e => {
  if (e.data === 'activar') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;

  // Nunca interceptar métodos que mutan estado, ni nada de otro origen.
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  e.respondWith(
    caches.open(CACHE).then(cache => cache.match(req).then(hit => hit || fetch(req).catch(() => {
      // Sin conexión, solo la navegación cae en la página guardada.
      if (req.mode === 'navigate') return cache.match('./index.html');
      return Response.error();
    })))
  );
});
