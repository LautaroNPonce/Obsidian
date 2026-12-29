// Escapar texto antes de ponerlo en la página.

// ══ ESCAPE HTML — todo dato del usuario pasa por acá antes de innerHTML ══
const ESCMAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;', '=': '&#61;', '/': '&#47;' };
export const esc = v => String(v ?? '').replace(/[&<>"'`=\/]/g, c => ESCMAP[c]);
