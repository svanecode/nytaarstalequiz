// Papkassen. Det samme element lever gennem pakning, ventetid og tale, så gæsten aldrig mister den af syne.
const PLADS = { stjerne: [7, 12.5, 18, 23.5, 29], raket: [42, 53.5, 65], kanon: [78, 91.5] }, VIP = [-7, 4, -3, 6, 2];
const TEGN = {
  stjerne: '<svg viewBox="0 0 14 130"><path d="M7 60V130" stroke="#4d4b49" stroke-width="2.5"/><path d="M7 5V66" stroke="#77736e" stroke-width="7" stroke-linecap="round"/><path d="M5.5 10h.1M8.5 17h.1M6 26h.1M8.4 34h.1M5.8 43h.1M8 52h.1" stroke="#c9c4bb" stroke-width="2" stroke-linecap="round"/></svg>',
  raket: '<svg viewBox="0 0 34 130"><path d="M17 60V130" stroke="#c79a5f" stroke-width="4"/><path d="M4 26L17 2L30 26Z" fill="#fff4d6" stroke="#16181d" stroke-width="2.500" stroke-linejoin="round"/><path d="M7 26H27V88H7Z" fill="#e3271b"/><path d="M21 26H27V88H21Z" fill="#b01a10"/><path d="M7 40H27V54H7Z" fill="#fff4d6"/><path d="M7 60H27V64H7Z" fill="#ffd21f"/></svg>',
  kanon: '<svg viewBox="0 0 48 130"><path d="M24 36C24 22 34 24 33 12C32.6 7 37 4 41 5" fill="none" stroke="#3f8f4f" stroke-width="4" stroke-linecap="round"/><path d="M4 36H44V130H4Z" fill="#16181d"/><path d="M34 36H44V130H34Z" fill="#000"/><path d="M4 48H44V70H4Z" fill="#e3271b"/><path d="M24 50L27 56L33 56L28 60L30 67L24 63L18 67L20 60L15 56L21 56Z" fill="#ffd21f"/><ellipse cx="24" cy="36" rx="20" ry="5" fill="#3a3d45"/></svg>',
};
export function kasse(el) {
  const ind = el.querySelector('.indhold'), front = el.querySelector('.front'), ting = new Map();
  const plads = (type, nr) => ({ left: PLADS[type][nr] + '%', '--v': VIP[(nr * 2 + type.length) % 5] + 'deg' });
  return {
    front, tegn: t => TEGN[t],
    /** Sætter indholdet. picks: [{ id, type }]. Nye ting falder ned, fjernede løftes op. */
    fyld(picks, af = new Set()) {
      const nr = {}; for (const [id, e] of ting) if (!picks.some(p => p.id === id)) { e.remove(); ting.delete(id); }
      for (const p of picks) { const n = nr[p.type] = (nr[p.type] ?? -1) + 1; let e = ting.get(p.id); if (!e) { e = document.createElement('i'); e.className = 't ' + p.type; e.innerHTML = TEGN[p.type]; ind.append(e); ting.set(p.id, e); } for (const [a, v] of Object.entries(plads(p.type, n))) e.style.setProperty(a, v); e.classList.toggle('brugt', af.has(p.id)); }
    },
    ting: id => ting.get(id),
    luk() { el.classList.add('lukket'); }, aabn() { el.classList.remove('lukket'); },
    bump(styrke = 5) { el.animate([{ transform: 'none' }, { transform: `translateY(${styrke}px)` }, { transform: `translateY(${-styrke * .5}px) rotate(.3deg)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); },
  };
}
