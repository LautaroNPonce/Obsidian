// Cambiar de pantalla y mostrar u ocultar contraseñas escritas.

export function showS(id) { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); const el = document.getElementById(id); if (el) el.classList.add('active'); }
export function tv(id, btn) { const el = document.getElementById(id); if (!el) return; const ip = el.type === 'password'; el.type = ip ? 'text' : 'password'; btn.innerHTML = ip ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>'; }
