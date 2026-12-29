// Copiar y borrar el portapapeles a los 30 segundos.
import { showToast } from './toast.js';

let clipTimer = null;
// El portapapeles es legible por cualquier app/pestaña: se limpia a los 30s.
export function copyToClip(text, label) {
  navigator.clipboard.writeText(text).then(() => {
    showToast((label || 'Copiado') + ' · se borra en 30s');
    clearTimeout(clipTimer);
    clipTimer = setTimeout(() => { navigator.clipboard.writeText('').catch(() => { }); }, 30000);
  }).catch(() => showToast('No se pudo acceder al portapapeles', '#ef4444'));
}
