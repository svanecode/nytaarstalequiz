// Dansk er siden selv. Engelsk er et lag ovenpå i engelsk.js, som kun er i gang, når gæsten har valgt det. ?lang=en i et link vælger det også.
import { store } from './common.js';
import { oversaet, start } from './engelsk.js';
const valg = new URLSearchParams(location.search).get('lang'); if (valg === 'en' || valg === 'da') store.set('sprog', valg);
export const engelsk = store.get('sprog') === 'en' && !/^\/(studie|tal)\b/.test(location.pathname); // Ejerens egne sider er kun på dansk.
/** Til det, der ikke er almindelig tekst på siden: kongens bånd, skilte, spørgsmål og invitationen. */
export const t = engelsk ? oversaet : s => s;
export const skift = `<button type="button" class="sprog" lang="${engelsk ? 'da' : 'en'}">${engelsk ? 'Dansk' : 'English'}</button>`;
if (engelsk) start();
document.addEventListener('click', e => { if (!e.target.closest?.('.sprog')) return; store.set('sprog', engelsk ? 'da' : 'en'); const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null, '', u); location.reload(); });
