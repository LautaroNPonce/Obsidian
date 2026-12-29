// Medidor de fortaleza de una contraseña.

export function calcStr(p) {
  let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (p.length >= 20) s++;
  if (/[A-Z]/.test(p)) s++; if (/[a-z]/.test(p)) s++; if (/[0-9]/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
  const L = ['', 'Muy débil', 'Débil', 'Regular', 'Buena', 'Fuerte', 'Muy fuerte', 'Excelente'];
  const C = ['', '#ef4444', '#ef4444', '#f59e0b', '#f59e0b', '#6366f1', '#10b981', '#10b981'];
  const i = Math.max(1, Math.min(7, s)); return { score: s, label: L[i], color: C[i], pct: Math.round((s / 7) * 100) };
}
export function showStr(val, wid, fid, tid) {
  const w = document.getElementById(wid), f = document.getElementById(fid), t = document.getElementById(tid);
  if (!val) { w.style.display = 'none'; return; }
  const s = calcStr(val); w.style.display = 'block'; f.style.cssText = `width:${s.pct}%;background:${s.color}`; t.textContent = s.label; t.style.color = s.color;
}
