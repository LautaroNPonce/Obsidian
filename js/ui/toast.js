// Aviso breve al pie de la pantalla.

let tt;
export function showToast(msg, color) {
  document.getElementById('toast-msg').textContent = msg;
  const t = document.getElementById('toast'); t.style.background = color || 'var(--green)'; t.style.color = color ? '#fff' : '#022c1e';
  t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600);
}
