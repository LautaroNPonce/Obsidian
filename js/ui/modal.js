// Diálogo de confirmación.
import { estado } from '../estado.js';

export function openModal(title, sub, body, actions) {
  estado.turnoModal++;
  document.getElementById('m-title').innerHTML = title;
  document.getElementById('m-sub').innerHTML = sub;
  document.getElementById('m-body').innerHTML = body;
  const zona = document.getElementById('m-actions');
  zona.innerHTML = '';
  for (const a of actions) {
    const boton = document.createElement('button');
    boton.className = `btn ${a.cls}`; boton.innerHTML = a.lbl; boton.onclick = a.fn;
    zona.appendChild(boton);
  }
  document.getElementById('modal').classList.add('open');
}
export function closeModal() { estado.turnoModal++; document.getElementById('modal').classList.remove('open'); }
