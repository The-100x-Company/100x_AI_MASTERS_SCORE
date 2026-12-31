// Layout check of the portal (rule: a selector changes the drawing, never the size or the place of anything). Presses every selector and says what moved.
// Open the portal in a browser served over http, load this file as a script and run: await mide("#pane-me") and await mide("#pane-rank").
// Expected: every line ends in «ok», except «tabla evo» and «tabla actual» (the ranking rows grow to hold their small charts).
window.mide = async (raiz) => {
  const R = document.querySelector(raiz), out = [], pausa = ms => new Promise(r => setTimeout(r, ms))
  const foto = () => { const m = new Map(); R.querySelectorAll('button,select,.viz,.ev-box,.ar-list,.g-body,h3,.tw-body,aside').forEach(e => { if (e.closest('.evo') || e.closest('#rank-table')) return; const r = e.getBoundingClientRect(); if (r.width) m.set(e, [r.left + scrollX, r.top + scrollY, r.width, r.height].map(Math.round).join()) }); return { m, h: document.documentElement.scrollHeight } }
  const nom = e => (e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 18)
  const prueba = async (b, etq) => { if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') { out.push(etq + ' apagado'); return } const a = foto(); b.click(); await pausa(520); const z = foto(); const mov = [...a.m].filter(([e, v]) => e.isConnected && z.m.has(e) && z.m.get(e) !== v).map(([e, v]) => nom(e) + ' ' + v + ' → ' + z.m.get(e)); out.push(etq + (mov.length || a.h !== z.h ? ' MUEVE ' + mov.length + ' alto ' + (z.h - a.h) + ' ' + mov.slice(0, 2).join(' | ') : ' ok')) }
  for (const s of R.querySelectorAll('.evo-sw')) { const id = s.dataset.evo, q = n => R.querySelector('.evo-sw[data-evo="' + id + '"] [data-e="' + n + '"]'); await prueba(q(1), id + ' evo'); if (R.querySelector('.evo [data-dr]')) { const p = R.querySelector('.evo path[data-dr]'); if (p) { const ev = { click: () => p.dispatchEvent(new MouseEvent('click', { bubbles: true })), getAttribute: () => null }; await prueba(ev, id + ' abre'); await prueba(R.querySelector('.pl-c .btn'), id + ' vuelve') } } await prueba(q(0), id + ' actual') }
  for (const b of R.querySelectorAll('[data-ax],[data-gv],[data-pf]:not(select),[data-by]')) { await prueba(b, Object.values(b.dataset).join()) }
  return out
}
