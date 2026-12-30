// Cambiar de pantalla y mostrar u ocultar contraseñas escritas.

export function showS(id) { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); const el = document.getElementById(id); if (el) el.classList.add('active'); }
// Deja pintar «Cifrando…» antes de la cuenta lenta de la clave. Con la app en
// segundo plano el navegador no dibuja: el tope evita quedar esperando.
export const ceder = () => new Promise(r => {
  if (typeof requestAnimationFrame !== 'function') return r();
  const tope = setTimeout(r, 100);
  requestAnimationFrame(() => { clearTimeout(tope); setTimeout(r); });
});
// Nada de lo escrito para entrar, ni los códigos, queda en la página.
export function vaciarCamposDeAcceso() {
  for (const id of ['sm-inp', 'sc-inp', 'lock-inp', 'lock-equipo', 'rec-inp', 'res-clave', 'res-equipo', 'res-rec', 'cod-chk-equipo', 'cod-chk-rec', 'cod-chk-clave']) {
    const el = document.getElementById(id); if (el) el.value = '';
  }
  for (const id of ['sm-err', 'sc-err', 'lock-err', 'cod-equipo', 'cod-rec', 'cod-err', 'rec-err', 'res-err', 'res-nombre']) {
    const el = document.getElementById(id); if (el) el.textContent = '';
  }
}
export function tv(id, btn) { const el = document.getElementById(id); if (!el) return; const ip = el.type === 'password'; el.type = ip ? 'text' : 'password'; btn.innerHTML = ip ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>'; }
